import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { IkonaVpravo } from "./ikony";

// Tlačidlá podľa manuálu značky: zaoblené, tučné, hlavné je tyrkysové s antracitovým textom.
const tlacidloZaklad =
  "inline-flex items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55";
export const tlacidlo = {
  hlavne: `${tlacidloZaklad} bg-tyrkys px-5 py-2.5 text-antracit enabled:hover:bg-antracit enabled:hover:text-white [a&]:hover:bg-antracit [a&]:hover:text-white`,
  vedlajsie: `${tlacidloZaklad} border border-linka-silna bg-white px-4.5 py-2 text-atrament enabled:hover:border-petrol enabled:hover:bg-mata [a&]:hover:border-petrol [a&]:hover:bg-mata`,
  male: `${tlacidloZaklad} border border-linka-silna bg-white px-3 py-1 text-sm text-atrament enabled:hover:border-petrol enabled:hover:bg-mata [a&]:hover:border-petrol [a&]:hover:bg-mata`,
  tiche: `${tlacidloZaklad} px-4 py-2 text-tlmena enabled:hover:bg-mata enabled:hover:text-atrament`,
};

export const pole =
  "block w-full rounded-xl border border-sivy/70 bg-white px-3.5 py-2.5 text-atrament outline-none placeholder:text-tlmena/70 focus:border-petrol focus:ring-3 focus:ring-tyrkys/25 disabled:bg-mata disabled:text-tlmena";
export const popisPola = "mb-1.5 block text-sm font-bold";

/** Odkaz v texte: tučný, bez podčiarknutia, pri prejdení petrolejový. */
export const odkaz = "font-bold transition-colors hover:text-petrol";

/** Drobčeková navigácia: Klienti / Ing. Róbert Kováč / Hovor */
export function Drobky({ polozky }: { polozky: { nazov: string; href?: string }[] }) {
  return (
    <nav aria-label="Kde sa nachádzate" className="mb-3 text-[0.94rem]">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-tlmena">
        {polozky.map((p, i) => (
          <li key={i} className="flex min-w-0 items-center gap-2">
            {i > 0 && (
              <span aria-hidden className="text-sivy">
                /
              </span>
            )}
            {p.href ? (
              <Link href={p.href} className="transition-colors hover:text-petrol">
                {p.nazov}
              </Link>
            ) : (
              <span aria-current="page" className="truncate text-atrament">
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
          <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[2rem] leading-[1.15] font-bold tracking-[-0.02em] text-balance">
            {nadpis}
            {stitok}
          </h1>
          {popis && <div className="mt-2 max-w-[62ch] text-tlmena">{popis}</div>}
        </div>
        {akcie && <div className="flex max-w-full flex-wrap gap-2">{akcie}</div>}
      </div>
    </header>
  );
}

export function Stitok({ children, druh = "obrys" }: { children: ReactNode; druh?: "obrys" | "plny" | "tlmeny" | "varovanie" }) {
  const farby = {
    obrys: "border border-petrol/40 text-petrol",
    plny: "bg-tyrkys text-antracit",
    tlmeny: "bg-mata text-tlmena",
    varovanie: "bg-varovanie/10 text-varovanie",
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-[0.7rem] leading-none font-bold tracking-[0.1em] whitespace-nowrap uppercase ${farby[druh]}`}>
      {children}
    </span>
  );
}

type Cislo = { nazov: string; hodnota: ReactNode; pozn?: ReactNode; href?: string };

/** Rad čísel v jednom rámčeku, oddelených tenkou čiarou. */
export function Cisla({ polozky }: { polozky: Cislo[] }) {
  return (
    <div
      style={{ "--stlpce": polozky.length } as CSSProperties}
      className="grid grid-cols-2 gap-px overflow-hidden rounded-karta border border-linka-silna bg-linka-silna md:grid-cols-[repeat(var(--stlpce),minmax(0,1fr))] [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1"
    >
      {polozky.map((p) => {
        const obsah = (
          <>
            <span className="block text-[0.94rem] text-tlmena">{p.nazov}</span>
            <span className="mt-1 block text-[1.7rem] leading-tight font-bold tracking-[-0.02em]">{p.hodnota}</span>
            {p.pozn && <span className="mt-0.5 block text-sm text-tlmena">{p.pozn}</span>}
          </>
        );
        return p.href ? (
          <Link key={p.nazov} href={p.href} className="block bg-white px-5 py-4 transition-colors hover:bg-mata">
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
  hovor: { nazov: "Hovor", farba: "bg-petrol" },
  email: { nazov: "E-mail", farba: "bg-tyrkys" },
  uloha: { nazov: "Úloha", farba: "bg-antracit" },
  spravy: { nazov: "Chat", farba: "bg-sivy" },
} as const;

export type TypKomunikacie = keyof typeof TYPY;

/** Malý farebný štvorček (ako v symbole značky) a názov druhu komunikácie. */
export function Typ({ typ, bezNazvu = false }: { typ: TypKomunikacie; bezNazvu?: boolean }) {
  const t = TYPY[typ];
  return (
    <span className="inline-flex items-center gap-2 text-sm text-tlmena">
      <span aria-hidden className={`size-2 shrink-0 rounded-[2px] ${t.farba}`} />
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
  akcia?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-2.5 flex min-h-8 items-center justify-between gap-4">
        <h2 className="text-[1.15rem] leading-snug font-bold tracking-[-0.015em]">
          {nadpis}
          {pocet !== undefined && <span className="ml-2 font-normal text-tlmena">{pocet}</span>}
        </h2>
        {akcia}
      </div>
      {children}
    </section>
  );
}

export function OdkazDalej({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-1 text-[0.94rem] ${odkaz}`}>
      {children}
      <IkonaVpravo width={16} height={16} className="text-petrol" />
    </Link>
  );
}

export function Prazdne({ children }: { children: ReactNode }) {
  return <p className="border-b border-linka py-10 text-center text-tlmena">{children}</p>;
}

/** Obrysy počas načítania. */
export function Nacitavanie({ riadky = 6, cisla = false }: { riadky?: number; cisla?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Načítavam" className="animate-pulse">
      <div className="mb-8">
        <div className="h-4 w-40 rounded bg-mata" />
        <div className="mt-3 h-8 w-72 rounded bg-mata" />
      </div>
      {cisla && <div className="mb-10 h-24 rounded-karta bg-mata" />}
      <div className="border-t border-linka">
        {Array.from({ length: riadky }, (_, i) => (
          <div key={i} className="flex gap-6 border-b border-linka py-4">
            <div className="h-4 w-16 rounded bg-mata" />
            <div className="h-4 flex-1 rounded bg-mata" />
            <div className="hidden h-4 w-24 rounded bg-mata sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Spoločný vzhľad zoznamov: hlavička stĺpcov a riadky s tenkou čiarou. */
export const zoznam = {
  obal: "-mx-3 border-t border-linka",
  hlavicka: "hidden px-3 py-2.5 text-sm text-tlmena border-b border-linka xl:grid xl:gap-6",
  riadok: "block w-full px-3 py-3.5 text-left border-b border-linka transition-colors hover:bg-mata/60 xl:grid xl:items-center xl:gap-6",
  riadokStaticky: "block px-3 py-3.5 border-b border-linka xl:grid xl:items-center xl:gap-6",
};
