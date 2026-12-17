"use client";

import Link from "next/link";
import { useState } from "react";

import type { ZapisInfo } from "@/lib/vykazy";
import { IkonaVpravo } from "./ikony";
import { Prazdne, TrelloTlacidlo, Typ, type TypKomunikacie, zoznam } from "./ui";
import { type UlohaZobrazenie, ZoznamUloh } from "./zoznam-uloh";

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
  trello: string | null;
};

type Zalozka = "vsetko" | "hovor" | "email" | "uloha";

const STLPCE = "xl:grid-cols-[5.5rem_minmax(0,1fr)_auto_1rem]";

function Riadok({ r }: { r: RiadokOsi }) {
  const obsah = (
    <>
      <span className="hidden text-[0.94rem] leading-snug tabular-nums xl:block">
        {r.den}
        <span className="block text-slaba">{r.cas}</span>
      </span>
      <span className="block min-w-0">
        <span className={`block ${r.tlmeny ? "text-tlmena" : "font-medium"}`}>{r.nazov}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-tlmena">
          <Typ typ={r.typ} />
          <span className="xl:hidden">· {r.den} {r.cas}</span>
          {r.meta && <span>· {r.meta}</span>}
          {r.vpravo && (
            <span className={`xl:hidden ${r.varovanie ? "text-varovanie" : ""}`}>· {r.vpravo}</span>
          )}
        </span>
      </span>
      <span className={`hidden text-right text-[0.94rem] tabular-nums xl:block ${r.varovanie ? "text-varovanie" : ""}`}>
        {r.trello ? <TrelloTlacidlo href={r.trello} /> : r.vpravo}
      </span>
      <span className="hidden xl:block">{r.href && <IkonaVpravo width={16} height={16} className="text-slaba" />}</span>
    </>
  );
  if (r.href) {
    return (
      <Link href={r.href} className={`${zoznam.riadok} ${STLPCE}`}>
        {obsah}
      </Link>
    );
  }
  return (
    <div className={`${zoznam.riadokStaticky} ${STLPCE}`}>
      {obsah}
      {r.trello && (
        <span className="mt-2 block xl:hidden">
          <TrelloTlacidlo href={r.trello} />
        </span>
      )}
    </div>
  );
}

/** Všetka komunikácia s klientom: záložky podľa druhu, zoskupené po mesiacoch. */
export function OsKlienta({
  riadky,
  ulohy,
  zapis = null,
}: {
  riadky: RiadokOsi[];
  ulohy: UlohaZobrazenie[];
  zapis?: ZapisInfo | null;
}) {
  const [zalozka, setZalozka] = useState<Zalozka>("vsetko");
  const pocet = (t: TypKomunikacie) => riadky.filter((r) => r.typ === t).length;
  const zalozky: { id: Zalozka; nazov: string; pocet: number }[] = [
    { id: "vsetko", nazov: "Všetko", pocet: riadky.length },
    { id: "hovor", nazov: "Hovory", pocet: pocet("hovor") },
    { id: "email", nazov: "E-maily", pocet: pocet("email") },
    { id: "uloha", nazov: "Úlohy v Trelle", pocet: ulohy.length },
  ];
  const vybrane = zalozka === "vsetko" ? riadky : riadky.filter((r) => r.typ === zalozka);

  return (
    <section aria-label="Komunikácia s klientom">
      <div role="tablist" aria-label="Druh komunikácie" className="flex gap-6 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-linka)] [scrollbar-width:none]">
        {zalozky.map((z) => {
          const aktivna = z.id === zalozka;
          return (
            <button
              key={z.id}
              type="button"
              role="tab"
              aria-selected={aktivna}
              onClick={() => setZalozka(z.id)}
              className={`shrink-0 border-b-2 pb-2.5 whitespace-nowrap transition-colors ${
                aktivna ? "border-znacka font-medium text-atrament" : "border-transparent text-tlmena hover:text-atrament"
              }`}
            >
              {z.nazov} <span className="ml-0.5 font-normal text-slaba tabular-nums">{z.pocet}</span>
            </button>
          );
        })}
      </div>

      {zalozka === "uloha" ? (
        <div className="mt-4 [&>div]:border-t-0">
          <ZoznamUloh ulohy={ulohy} sHladanim={false} zapis={zapis} />
        </div>
      ) : vybrane.length === 0 ? (
        <Prazdne>Zatiaľ tu nič nie je.</Prazdne>
      ) : (
        <ul className="-mx-3">
          {vybrane.map((r, i) => (
            <li key={r.id}>
              {(i === 0 || vybrane[i - 1].mesiac !== r.mesiac) && (
                <h3 className="border-b border-linka px-3 pt-6 pb-2 text-sm font-medium text-slaba">{r.mesiac}</h3>
              )}
              <Riadok r={r} />
            </li>
          ))}
        </ul>
      )}

      {zalozka === "vsetko" && riadky.some((r) => r.typ === "spravy") && (
        <p className="mt-4 text-sm text-slaba">
          Pri chate vidíte len počet správ za deň. Obsah správ sa kvôli súkromiu na serveri neukladá.
        </p>
      )}
    </section>
  );
}
