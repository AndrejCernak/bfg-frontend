"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { sklon } from "@/lib/datum";
import { normalizuj } from "@/lib/text";
import type { EmailRiadok, StavEmailov } from "@/lib/zoznamy";
import { Hladanie, Panel, Pocet } from "./hladanie";
import { IkonaVpravo } from "./ikony";
import { Prazdne, zoznam } from "./ui";

const STLPCE = "xl:grid-cols-[6.5rem_14rem_minmax(0,1fr)_9rem_1rem]";
const PRAZDNE: Record<StavEmailov, string> = {
  zaradene: "Zatiaľ tu nie je žiadny e-mail.",
  nezaradene: "Všetky e-maily sú zaradené.",
  skryte: "Žiadny e-mail nie je skrytý.",
};

export function ZoznamEmailov({ emaily, stav }: { emaily: EmailRiadok[]; stav: StavEmailov }) {
  const [hladat, setHladat] = useState("");
  const vysledok = useMemo(() => {
    const q = normalizuj(hladat.trim());
    if (!q) return emaily;
    return emaily.filter((e) => normalizuj(`${e.klient} ${e.od} ${e.komu} ${e.odoslany ? "odoslaný" : ""} ${e.predmet} ${e.uryvok}`).includes(q));
  }, [emaily, hladat]);

  return (
    <>
      <Panel>
        <Hladanie hodnota={hladat} zmen={setHladat} popis="Hľadať klienta, adresu alebo predmet" />
        <Pocet>
          {vysledok.length} {sklon(vysledok.length, "e-mail", "e-maily", "e-mailov")}
        </Pocet>
      </Panel>
      <div className={zoznam.obal}>
        <div aria-hidden className={`${zoznam.hlavicka} ${STLPCE}`}>
          <span>Dátum</span>
          <span>{stav === "zaradene" ? "Klient" : "Odosielateľ"}</span>
          <span>Predmet</span>
          <span>{stav === "nezaradene" ? "Návrh od AI" : "Úlohy"}</span>
          <span />
        </div>
        {vysledok.length === 0 && <Prazdne>{hladat ? "Žiadny e-mail nezodpovedá hľadaniu." : PRAZDNE[stav]}</Prazdne>}
        <ul>
          {vysledok.map((e) => {
            const ulohy = e.ulohy > 0 ? `${e.ulohy} ${sklon(e.ulohy, "úloha", "úlohy", "úloh")}` : "–";
            return (
              <li key={e.id}>
                <Link href={e.href} className={`${zoznam.riadok} ${STLPCE}`}>
                  <span className="block xl:hidden">
                    <span className="block font-bold">{e.predmet}</span>
                    <span className="mt-0.5 block text-sm text-tlmena">
                      {e.klient || e.od} · {e.odoslany && "odoslaný · "}
                      {e.den} {e.cas}
                      {stav === "nezaradene" && e.navrh && ` · asi ${e.navrh}`}
                    </span>
                  </span>
                  <span className="hidden xl:contents">
                    <span className="text-[0.94rem]">
                      {e.den} <span className="text-tlmena">{e.cas}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate">{e.klient || e.od}</span>
                      {e.klient && <span className="block truncate text-sm text-tlmena">{e.odoslany ? `Odoslal(a) ${e.od}` : e.od}</span>}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{e.predmet}</span>
                      <span className="block truncate text-sm text-tlmena">{e.uryvok}</span>
                    </span>
                    <span className="truncate text-[0.94rem] text-tlmena">{stav === "nezaradene" ? e.navrh || "–" : ulohy}</span>
                    <IkonaVpravo width={16} height={16} className="text-petrol" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
