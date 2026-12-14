"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { KlientRiadok } from "@/lib/klient";
import { sklon } from "@/lib/datum";
import { normalizuj } from "@/lib/text";
import { Hladanie, Panel } from "./hladanie";
import { IkonaVpravo } from "./ikony";
import { Prazdne, Stitok, zoznam } from "./ui";

const STLPCE = "xl:grid-cols-[minmax(0,1fr)_10rem_4.5rem_4.5rem_4.5rem_4.5rem_9rem_1rem]";

export function ZoznamKlientov({ klienti }: { klienti: KlientRiadok[] }) {
  const [hladat, setHladat] = useState("");
  const [poradie, setPoradie] = useState<"kontakt" | "meno">("kontakt");

  const vysledok = useMemo(() => {
    const q = normalizuj(hladat.trim());
    const zoz = q
      ? klienti.filter((k) => normalizuj(`${k.meno} ${k.email} ${k.poradcovia.join(" ")}`).includes(q))
      : [...klienti];
    return poradie === "meno"
      ? zoz.sort((a, b) => a.meno.localeCompare(b.meno, "sk"))
      : zoz.sort((a, b) => b.poslednyDatum.localeCompare(a.poslednyDatum));
  }, [klienti, hladat, poradie]);

  return (
    <>
      <Panel>
        <Hladanie hodnota={hladat} zmen={setHladat} popis="Hľadať meno, e-mail alebo poradcu" />
        <label className="flex items-center gap-2 text-[0.94rem] text-tlmena">
          Zoradiť
          <select
            value={poradie}
            onChange={(e) => setPoradie(e.target.value as "kontakt" | "meno")}
            className="rounded-md border border-linka-silna bg-white px-2.5 py-1.5 text-atrament outline-none focus:border-znacka"
          >
            <option value="kontakt">podľa posledného kontaktu</option>
            <option value="meno">podľa mena</option>
          </select>
        </label>
      </Panel>
      <div className={zoznam.obal}>
        <div aria-hidden className={`${zoznam.hlavicka} ${STLPCE}`}>
          <span>Klient</span>
          <span>Poradca</span>
          <span className="text-right">Hovory</span>
          <span className="text-right">E-maily</span>
          <span className="text-right">Úlohy</span>
          <span className="text-right">Správy</span>
          <span>Posledný kontakt</span>
          <span />
        </div>
        {vysledok.length === 0 && <Prazdne>Žiadny klient nezodpovedá hľadaniu.</Prazdne>}
        <ul>
          {vysledok.map((k) => (
            <li key={k.id}>
              <Link href={`/klient/${encodeURIComponent(k.id)}`} className={`${zoznam.riadok} ${STLPCE}`}>
                <span className="flex min-w-0 items-center justify-between gap-3 xl:block">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-medium">{k.meno}</span>
                      {k.znacka && <Stitok>{k.znacka}</Stitok>}
                    </span>
                    <span className="block truncate text-sm text-tlmena">{k.email || "bez e-mailu"}</span>
                  </span>
                  <IkonaVpravo width={16} height={16} className="shrink-0 text-slaba xl:hidden" />
                </span>
                <span className="mt-1 block text-sm text-tlmena xl:hidden">
                  {k.hovory} {sklon(k.hovory, "hovor", "hovory", "hovorov")} · {k.emaily}{" "}
                  {sklon(k.emaily, "e-mail", "e-maily", "e-mailov")} · {k.ulohy} {sklon(k.ulohy, "úloha", "úlohy", "úloh")}{" "}
                  · naposledy {k.poslednyKontakt}
                </span>
                <span className="hidden xl:contents">
                  <span className="truncate text-[0.94rem] text-tlmena">{k.poradcovia.join(", ") || "–"}</span>
                  <span className="text-right tabular-nums">{k.hovory}</span>
                  <span className="text-right tabular-nums">{k.emaily}</span>
                  <span className="text-right tabular-nums">{k.ulohy}</span>
                  <span className="text-right tabular-nums">{k.spravy}</span>
                  <span className="text-[0.94rem]">{k.poslednyKontakt}</span>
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
