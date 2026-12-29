"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";

import type { Uloha } from "@/lib/ulohy";
import { IkonaVpravo } from "./ikony";
import { useOkna } from "./okna";
import { Posuvne } from "./posuvne";
import { BODKA, Prazdne, Typ, type TypKomunikacie, zoznam } from "./ui";
import { RiadkyUloh } from "./zoznam-uloh";

export type RiadokOsi = {
  id: string;
  typ: TypKomunikacie;
  mesiac: string;
  den: string;
  cas: string;
  nazov: string;
  tlmeny: boolean;
  meta: string;
  vpravo: string;
  varovanie: boolean;
  href: string | null;
};

type Zalozka = "vsetko" | "hovor" | "email" | "uloha" | "info";

const STLPCE = "xl:grid-cols-[5.5rem_minmax(0,1fr)_auto_1rem]";

function Riadok({ r }: { r: RiadokOsi }) {
  const { uloha } = useOkna();
  const obsah = (
    <>
      <span className="hidden text-[0.94rem] leading-snug xl:block">
        {r.den}
        <span className="block text-tlmena">{r.cas}</span>
      </span>
      <span className="block min-w-0">
        <span className={`block leading-snug ${r.tlmeny ? "text-tlmena" : "font-bold"}`}>{r.nazov}</span>
        <span className="mt-0.5 block text-sm text-tlmena">
          <Typ typ={r.typ} />
          <span className="xl:hidden">
            {BODKA}
            {`${r.den} ${r.cas}`.replaceAll(" ", "\u00a0")}
          </span>
          {r.meta && BODKA + r.meta}
          {r.vpravo && (
            <span className="xl:hidden">
              {BODKA}
              <span className={r.varovanie ? "text-varovanie" : ""}>{r.vpravo}</span>
            </span>
          )}
        </span>
      </span>
      <span className={`hidden text-right text-[0.94rem] xl:block ${r.varovanie ? "text-varovanie" : ""}`}>{r.vpravo}</span>
      <span className="hidden xl:block">{(r.href || r.typ === "uloha") && <IkonaVpravo width={16} height={16} className="text-petrol" />}</span>
    </>
  );
  if (r.href) {
    return (
      <Link href={r.href} className={`${zoznam.riadok} ${STLPCE}`}>
        {obsah}
      </Link>
    );
  }
  if (r.typ === "uloha") {
    return (
      <button type="button" onClick={() => uloha(r.id)} className={`${zoznam.riadok} ${STLPCE}`}>
        {obsah}
      </button>
    );
  }
  return <div className={`${zoznam.riadokStaticky} ${STLPCE}`}>{obsah}</div>;
}

/**
 * Všetka komunikácia s klientom: záložky podľa druhu, zoskupené po mesiacoch.
 * Údaje o klientovi (info) sú na počítači vpravo, na mobile majú vlastnú záložku, inak by boli až pod celou osou.
 */
export function OsKlienta({ riadky, ulohy, info }: { riadky: RiadokOsi[]; ulohy: Uloha[]; info: ReactNode }) {
  const [zalozka, setZalozka] = useState<Zalozka>("vsetko");
  const pocet = (t: TypKomunikacie) => riadky.filter((r) => r.typ === t).length;
  const zalozky: { id: Zalozka; nazov: string; pocet?: number }[] = [
    { id: "vsetko", nazov: "Všetko", pocet: riadky.length },
    { id: "uloha", nazov: "Úlohy", pocet: ulohy.length },
    { id: "hovor", nazov: "Hovory", pocet: pocet("hovor") },
    { id: "email", nazov: "E-maily", pocet: pocet("email") },
    { id: "info", nazov: "O klientovi" },
  ];
  const vybrane = zalozka === "vsetko" ? riadky : riadky.filter((r) => r.typ === zalozka);

  return (
    <section aria-label="Komunikácia s klientom">
      <Posuvne vybrane={zalozka} role="tablist" aria-label="Druh komunikácie" className="gap-4 shadow-[inset_0_-1px_0_var(--color-linka-silna)] sm:gap-6">
        {zalozky.map((z) => {
          const aktivna = z.id === zalozka;
          return (
            <button
              key={z.id}
              type="button"
              role="tab"
              aria-selected={aktivna}
              onClick={() => setZalozka(z.id)}
              className={`shrink-0 border-b-3 pt-1 pb-2.5 whitespace-nowrap transition-colors max-sm:text-[0.94rem] ${z.id === "info" ? "xl:hidden" : ""} ${
                aktivna ? "border-tyrkys font-bold text-atrament" : "border-transparent text-tlmena hover:text-atrament"
              }`}
            >
              {z.nazov} {z.pocet !== undefined && <span className="ml-0.5 font-normal text-tlmena">{z.pocet}</span>}
            </button>
          );
        })}
      </Posuvne>

      {zalozka === "info" ? (
        <div className="pt-6">{info}</div>
      ) : vybrane.length === 0 && (zalozka !== "uloha" || ulohy.length === 0) ? (
        <Prazdne>Zatiaľ tu nič nie je.</Prazdne>
      ) : zalozka === "uloha" ? (
        <div className="[&>ul]:border-t-0">
          <RiadkyUloh ulohy={ulohy} bezKlienta />
        </div>
      ) : (
        <ul className="-mx-3">
          {vybrane.map((r, i) => (
            <li key={r.id}>
              {(i === 0 || vybrane[i - 1].mesiac !== r.mesiac) && (
                <h3 className="border-b border-linka px-3 pt-6 pb-2 text-sm font-bold text-petrol">{r.mesiac}</h3>
              )}
              <Riadok r={r} />
            </li>
          ))}
        </ul>
      )}

      {zalozka === "vsetko" && riadky.some((r) => r.typ === "spravy") && (
        <p className="mt-4 text-sm text-tlmena">
          Pri chate vidíte len počet správ za deň. Obsah správ sa kvôli súkromiu na serveri neukladá.
        </p>
      )}
    </section>
  );
}
