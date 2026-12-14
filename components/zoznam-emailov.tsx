"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { sklon } from "@/lib/datum";
import { normalizuj } from "@/lib/text";
import type { EmailRiadok } from "@/lib/zoznamy";
import { Hladanie, Panel, Pocet } from "./hladanie";
import { IkonaVpravo } from "./ikony";
import { Prazdne, zoznam } from "./ui";

const STLPCE = "xl:grid-cols-[6rem_12rem_minmax(0,1fr)_6rem_1rem]";

export function ZoznamEmailov({ emaily }: { emaily: EmailRiadok[] }) {
  const [hladat, setHladat] = useState("");
  const vysledok = useMemo(() => {
    const q = normalizuj(hladat.trim());
    if (!q) return emaily;
    return emaily.filter((e) => normalizuj(`${e.klient} ${e.predmet} ${e.uryvok}`).includes(q));
  }, [emaily, hladat]);

  return (
    <>
      <Panel>
        <Hladanie hodnota={hladat} zmen={setHladat} popis="Hľadať klienta alebo predmet" />
        <Pocet>
          {vysledok.length} {sklon(vysledok.length, "e-mail", "e-maily", "e-mailov")}
        </Pocet>
      </Panel>
      <div className={zoznam.obal}>
        <div aria-hidden className={`${zoznam.hlavicka} ${STLPCE}`}>
          <span>Dátum</span>
          <span>Od klienta</span>
          <span>Predmet</span>
          <span>Úlohy</span>
          <span />
        </div>
        {vysledok.length === 0 && <Prazdne>Žiadny e-mail nezodpovedá hľadaniu.</Prazdne>}
        <ul>
          {vysledok.map((e) => (
            <li key={e.id}>
              <Link href={e.href} className={`${zoznam.riadok} ${STLPCE}`}>
                <span className="block xl:hidden">
                  <span className="block font-medium">{e.predmet}</span>
                  <span className="mt-0.5 block text-sm text-tlmena">
                    {e.klient} · {e.den} {e.cas}
                  </span>
                </span>
                <span className="hidden xl:contents">
                  <span className="text-[0.94rem] tabular-nums">
                    {e.den} <span className="text-slaba">{e.cas}</span>
                  </span>
                  <span className="truncate">{e.klient}</span>
                  <span className="min-w-0">
                    <span className="block font-medium">{e.predmet}</span>
                    <span className="block truncate text-sm text-tlmena">{e.uryvok}</span>
                  </span>
                  <span className="text-[0.94rem] text-tlmena">
                    {e.ulohy > 0 ? `${e.ulohy} ${sklon(e.ulohy, "úloha", "úlohy", "úloh")}` : "–"}
                  </span>
                  <IkonaVpravo width={16} height={16} className="text-slaba" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
