import Link from "next/link";
import type { ReactNode } from "react";

import { IkonaOdkaz, IkonaVpravo } from "./ikony";

export const tlacidlo =
  "inline-flex items-center justify-center gap-2 rounded-md border border-linka-silna bg-white px-3.5 py-2 font-medium whitespace-nowrap text-atrament transition-colors hover:bg-papier";

/** Drobčeková navigácia: Klienti / Ing. Róbert Kováč / Hovor */
export function Drobky({ polozky }: { polozky: { nazov: string; href?: string }[] }) {
  return (
    <nav aria-label="Kde sa nachádzate" className="mb-3 text-[0.94rem]">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-tlmena">
        {polozky.map((p, i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden className="text-linka-silna">
                /
              </span>
            )}
            {p.href ? (
              <Link href={p.href} className="hover:text-atrament hover:underline hover:underline-offset-4">
                {p.nazov}
              </Link>
            ) : (
              <span aria-current="page" className="text-atrament">
                {p.nazov}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Hlavicka({
  drobky,
  nadpis,
  stitok,
  popis,
  akcie,
}: {
  drobky?: { nazov: string; href?: string }[];
  nadpis: ReactNode;
  stitok?: ReactNode;
  popis?: ReactNode;
  akcie?: ReactNode;
}) {
  return (
    <header className="mb-8">
      {drobky && <Drobky polozky={drobky} />}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[1.75rem] leading-tight font-semibold tracking-[-0.015em] text-balance">
            {nadpis}
            {stitok}
          </h1>
          {popis && <div className="mt-2 text-tlmena">{popis}</div>}
        </div>
        {akcie && <div className="flex shrink-0 flex-wrap gap-2">{akcie}</div>}
      </div>
    </header>
  );
}

export function Stitok({ children }: { children: ReactNode }) {
  return (
    <span className="rounded border border-linka-silna px-1.5 py-0.5 text-[0.7rem] leading-none font-medium tracking-[0.06em] text-tlmena uppercase">
      {children}
    </span>
  );
}

type Cislo = { nazov: string; hodnota: ReactNode; pozn?: ReactNode; href?: string };

/** Rad čísel v jednom rámčeku, oddelených tenkou čiarou. */
export function Cisla({ polozky }: { polozky: Cislo[] }) {
  return (
    <div
      style={{ "--stlpce": polozky.length } as React.CSSProperties}
      className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-linka bg-linka md:grid-cols-[repeat(var(--stlpce),minmax(0,1fr))] [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1"
    >
      {polozky.map((p) => {
        const obsah = (
          <>
            <span className="block text-[0.94rem] text-tlmena">{p.nazov}</span>
            <span className="mt-1 block text-[1.6rem] leading-tight font-semibold tracking-tight tabular-nums">
              {p.hodnota}
            </span>
            {p.pozn && <span className="mt-0.5 block text-sm text-slaba">{p.pozn}</span>}
          </>
        );
        return p.href ? (
          <Link key={p.nazov} href={p.href} className="block bg-white px-5 py-4 transition-colors hover:bg-papier">
            {obsah}
          </Link>
        ) : (
          <div key={p.nazov} className="bg-white px-5 py-4">
            {obsah}
          </div>
        );
      })}
    </div>
  );
}

const TYPY = {
  hovor: { nazov: "Hovor", farba: "bg-hovor" },
  email: { nazov: "E-mail", farba: "bg-email" },
  uloha: { nazov: "Úloha", farba: "bg-uloha" },
  spravy: { nazov: "Chat", farba: "bg-spravy" },
} as const;

export type TypKomunikacie = keyof typeof TYPY;

/** Malá farebná bodka a názov druhu komunikácie. */
export function Typ({ typ, bezNazvu = false }: { typ: TypKomunikacie; bezNazvu?: boolean }) {
  const t = TYPY[typ];
  return (
    <span className="inline-flex items-center gap-2 text-sm text-tlmena">
      <span aria-hidden className={`size-2 shrink-0 rounded-full ${t.farba}`} />
      {bezNazvu ? <span className="sr-only">{t.nazov}</span> : t.nazov}
    </span>
  );
}

export function Sekcia({
  nadpis,
  pocet,
  akcia,
  children,
  className = "",
}: {
  nadpis: string;
  pocet?: number;
  akcia?: { nazov: string; href: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h2 className="text-[1.05rem] font-semibold">
          {nadpis}
          {pocet !== undefined && <span className="ml-2 font-normal text-slaba tabular-nums">{pocet}</span>}
        </h2>
        {akcia && (
          <Link href={akcia.href} className="inline-flex items-center gap-1 text-[0.94rem] text-znacka hover:underline hover:underline-offset-4">
            {akcia.nazov}
            <IkonaVpravo width={16} height={16} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function TrelloTlacidlo({ href, popis = "Trello" }: { href: string; popis?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-md border border-linka-silna bg-white px-2.5 py-1 text-sm font-medium whitespace-nowrap text-atrament transition-colors hover:bg-papier"
    >
      {popis}
      <IkonaOdkaz width={14} height={14} className="text-slaba" />
      <span className="sr-only">(otvorí sa v novom okne)</span>
    </a>
  );
}

export function Prazdne({ children }: { children: ReactNode }) {
  return <p className="border-b border-linka py-10 text-center text-tlmena">{children}</p>;
}

/** Sivé obrysy počas načítania. */
export function Nacitavanie({ riadky = 6, cisla = false }: { riadky?: number; cisla?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Načítavam" className="animate-pulse">
      <div className="mb-8">
        <div className="h-4 w-40 rounded bg-papier" />
        <div className="mt-3 h-8 w-72 rounded bg-papier" />
      </div>
      {cisla && <div className="mb-10 h-24 rounded-lg bg-papier" />}
      <div className="border-t border-linka">
        {Array.from({ length: riadky }, (_, i) => (
          <div key={i} className="flex gap-6 border-b border-linka py-4">
            <div className="h-4 w-16 rounded bg-papier" />
            <div className="h-4 flex-1 rounded bg-papier" />
            <div className="hidden h-4 w-24 rounded bg-papier sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Spoločný vzhľad zoznamov: hlavička stĺpcov a riadky s tenkou čiarou. */
export const zoznam = {
  obal: "-mx-3 border-t border-linka",
  hlavicka: "hidden px-3 py-2.5 text-sm text-slaba border-b border-linka xl:grid xl:gap-6",
  riadok:
    "block px-3 py-3.5 border-b border-linka transition-colors hover:bg-papier xl:grid xl:items-center xl:gap-6",
  riadokStaticky: "block px-3 py-3.5 border-b border-linka xl:grid xl:items-center xl:gap-6",
};
