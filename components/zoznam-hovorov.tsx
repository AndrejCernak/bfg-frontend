"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { sklon } from "@/lib/datum";
import { normalizuj } from "@/lib/text";
import type { HovorRiadok } from "@/lib/zoznamy";
import { Hladanie, Panel, Pocet } from "./hladanie";
import { IkonaVpravo } from "./ikony";
import { BODKA, Prazdne, spoj, zoznam } from "./ui";

const STLPCE = "xl:grid-cols-[6rem_12rem_minmax(0,1fr)_9rem_5.5rem_1rem]";

export function ZoznamHovorov({ hovory }: { hovory: HovorRiadok[] }) {
  const [hladat, setHladat] = useState("");
  const vysledok = useMemo(() => {
    const q = normalizuj(hladat.trim());
    if (!q) return hovory;
    return hovory.filter((h) => normalizuj(`${h.klient} ${h.nazov} ${h.poradcovia}`).includes(q));
  }, [hovory, hladat]);

  return (
    <>
      <Panel>
        <Hladanie hodnota={hladat} zmen={setHladat} popis="Hľadať klienta, tému, poradcu" />
        <Pocet>
          {vysledok.length} {sklon(vysledok.length, "hovor", "hovory", "hovorov")}
        </Pocet>
      </Panel>
      <div className={zoznam.obal}>
        <div aria-hidden className={`${zoznam.hlavicka} ${STLPCE}`}>
          <span>Dátum</span>
          <span>Klient</span>
          <span>Téma hovoru</span>
          <span>Poradca</span>
          <span className="text-right">Dĺžka</span>
          <span />
        </div>
        {vysledok.length === 0 && <Prazdne>Žiadny hovor nezodpovedá hľadaniu.</Prazdne>}
        <ul>
          {vysledok.map((h) => (
            <li key={h.id}>
              <Link href={h.href} className={`${zoznam.riadok} ${STLPCE}`}>
                {/* mobil */}
                <span className="block xl:hidden">
                  <span className={`block leading-snug ${h.bezTemy ? "text-tlmena" : "font-bold"}`}>{h.nazov}</span>
                  <span className="mt-0.5 block text-sm text-tlmena">
                    {spoj([h.klient, `${h.den} ${h.cas}`, !h.zmeskany && h.dlzka, h.ulohy > 0 && `${h.ulohy} ${sklon(h.ulohy, "úloha", "úlohy", "úloh")}`])}
                    {h.zmeskany && (
                      <>
                        {BODKA}
                        <span className="text-varovanie">nezdvihnutý</span>
                      </>
                    )}
                  </span>
                </span>
                {/* počítač */}
                <span className="hidden xl:contents">
                  <span className="text-[0.94rem]">
                    {h.den} <span className="text-tlmena">{h.cas}</span>
                  </span>
                  <span className="truncate">{h.klient}</span>
                  <span className="min-w-0">
                    <span className={`block ${h.bezTemy ? "text-tlmena" : "font-bold"}`}>{h.nazov}</span>
                    {h.ulohy > 0 && (
                      <span className="block text-sm text-tlmena">
                        {h.ulohy} {sklon(h.ulohy, "úloha", "úlohy", "úloh")}
                      </span>
                    )}
                  </span>
                  <span className="truncate text-[0.94rem] text-tlmena">{h.poradcovia}</span>
                  <span className={`text-right text-[0.94rem] ${h.zmeskany ? "text-varovanie" : ""}`}>
                    {h.zmeskany ? "Nezdvihnutý" : h.dlzka}
                  </span>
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
