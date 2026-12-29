"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { hrefKlient } from "@/lib/cesty";
import { sklon } from "@/lib/datum";
import type { KlientRiadok } from "@/lib/klient";
import { normalizuj } from "@/lib/text";
import { Hladanie, Panel, Pocet } from "./hladanie";
import { IkonaVpravo } from "./ikony";
import { Prazdne, Stitok, spoj, zoznam } from "./ui";
import { Vyber } from "./vyber";

const STLPCE = "xl:grid-cols-[minmax(0,1fr)_9.5rem_3.5rem_4rem_4rem_4rem_9.5rem_1rem]";

/** „info@firma.sk, @firma.sk a 3 ďalšie“ */
function adresy(k: KlientRiadok) {
  if (k.adresy.length === 0) return "bez e-mailu";
  const zvysok = k.adresy.length - 2;
  return k.adresy.slice(0, 2).join(", ") + (zvysok > 0 ? ` a ${zvysok} ${sklon(zvysok, "ďalší", "ďalšie", "ďalších")}` : "");
}

const PORADIE = [
  { id: "kontakt", meno: "Podľa kontaktu" },
  { id: "meno", meno: "Podľa názvu" },
];

export function ZoznamKlientov({ klienti }: { klienti: KlientRiadok[] }) {
  const [hladat, setHladat] = useState("");
  const [poradie, setPoradie] = useState<"kontakt" | "meno">("kontakt");

  const vysledok = useMemo(() => {
    const q = normalizuj(hladat.trim());
    const zoz = klienti.filter((k) => !q || normalizuj([k.meno, ...k.adresy, ...k.osoby, ...k.poradcovia].join(" ")).includes(q));
    return zoz.sort((a, b) => (poradie === "meno" ? a.meno.localeCompare(b.meno, "sk") : b.poslednyDatum.localeCompare(a.poslednyDatum)));
  }, [klienti, hladat, poradie]);

  return (
    <>
      <Panel>
        <Hladanie hodnota={hladat} zmen={setHladat} popis="Hľadať klienta, e-mail alebo IČO" />
        <div className="sm:hidden">
          <Pocet>
            {vysledok.length} {sklon(vysledok.length, "klient", "klienti", "klientov")}
          </Pocet>
        </div>
        <div className="w-44 sm:w-48">
          <Vyber popis="Zoradiť" volby={PORADIE} hodnota={poradie} zmen={(p) => setPoradie(p as "kontakt" | "meno")} bezHladania oble />
        </div>
      </Panel>
      <div className={zoznam.obal}>
        <div aria-hidden className={`${zoznam.hlavicka} ${STLPCE}`}>
          <span>Klient</span>
          <span>Poradcovia</span>
          <span className="text-right">Úlohy</span>
          <span className="text-right">Hovory</span>
          <span className="text-right">E-maily</span>
          <span className="text-right">Správy</span>
          <span>Posledný kontakt</span>
          <span />
        </div>
        {vysledok.length === 0 && <Prazdne>Žiadny klient nezodpovedá hľadaniu.</Prazdne>}
        <ul>
          {vysledok.map((k) => (
            <li key={k.id}>
              <Link href={hrefKlient(k.id)} className={`${zoznam.riadok} ${STLPCE}`}>
                <span className="flex min-w-0 items-center justify-between gap-3 xl:block">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-bold">{k.meno}</span>
                      {k.znacka && <Stitok druh="tlmeny">{k.znacka}</Stitok>}
                    </span>
                    <span className="block truncate text-sm text-tlmena">{adresy(k)}</span>
                  </span>
                  <IkonaVpravo width={16} height={16} className="shrink-0 text-petrol xl:hidden" />
                </span>
                <span className="mt-1 block text-sm text-tlmena xl:hidden">
                  {spoj([
                    k.aktivne > 0 && `${k.aktivne} ${sklon(k.aktivne, "aktívna úloha", "aktívne úlohy", "aktívnych úloh")}`,
                    k.hovory > 0 && `${k.hovory} ${sklon(k.hovory, "hovor", "hovory", "hovorov")}`,
                    k.emaily > 0 && `${k.emaily} ${sklon(k.emaily, "e-mail", "e-maily", "e-mailov")}`,
                    `naposledy ${k.poslednyKontakt}`,
                  ])}
                </span>
                <span className="hidden xl:contents">
                  <span className="truncate text-[0.94rem] text-tlmena">{k.poradcovia.join(", ") || "–"}</span>
                  <span className={`text-right ${k.aktivne ? "font-bold" : "text-tlmena"}`}>{k.aktivne}</span>
                  <span className="text-right">{k.hovory}</span>
                  <span className="text-right">{k.emaily}</span>
                  <span className="text-right">{k.spravy}</span>
                  <span className="text-[0.94rem]">{k.poslednyKontakt}</span>
                  <IkonaVpravo width={16} height={16} className="text-petrol" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
