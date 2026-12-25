"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

import { IkonaEmail, IkonaHodiny, IkonaKlienti, IkonaNastavenia, IkonaPrehlad, IkonaReport, IkonaTelefon, IkonaUloha } from "./ikony";
import { useJa } from "./okna";

const SEKCIE = [
  { href: "/", nazov: "Prehľad", Ikona: IkonaPrehlad },
  { href: "/ulohy", nazov: "Úlohy", Ikona: IkonaUloha },
  { href: "/klienti", nazov: "Klienti", Ikona: IkonaKlienti },
  { href: "/emaily", nazov: "E-maily", Ikona: IkonaEmail },
  { href: "/hovory", nazov: "Hovory", Ikona: IkonaTelefon },
  { href: "/vykazy", nazov: "Výkazy času", Ikona: IkonaHodiny },
  { href: "/reporty", nazov: "Reporty", Ikona: IkonaReport },
  { href: "/nastavenia", nazov: "Nastavenia", Ikona: IkonaNastavenia },
] as const;

function jeAktivna(href: string, cesta: string) {
  if (href === "/") return cesta === "/";
  if (href === "/klienti") return cesta.startsWith("/klient");
  if (href === "/emaily") return cesta.startsWith("/email");
  return cesta.startsWith(href);
}

/** Číslo pri položke menu: moje aktívne úlohy a e-maily, ktoré treba zaradiť. */
function Pocet({ href }: { href: string }) {
  const ja = useJa();
  const n = href === "/ulohy" ? ja.mojeUlohy : href === "/emaily" ? ja.nezaradene : 0;
  if (!n) return null;
  const popis = href === "/ulohy" ? "mojich aktívnych úloh" : "nezaradených e-mailov";
  return (
    <span className={`ml-auto min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold ${href === "/emaily" ? "bg-tyrkys text-antracit" : "bg-antracit-3 text-svetly"}`}>
      {n}
      <span className="sr-only"> {popis}</span>
    </span>
  );
}

/** Bočné menu na počítači. */
export function MenuBocne() {
  return <MenuBocneObsah cesta={usePathname()} sPoctami />;
}

export function MenuBocneObsah({ cesta, sPoctami = false }: { cesta: string; sPoctami?: boolean }) {
  return (
    <nav aria-label="Hlavné menu" className="space-y-1">
      {SEKCIE.map(({ href, nazov, Ikona }) => {
        const aktivna = jeAktivna(href, cesta);
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktivna ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
              aktivna ? "bg-antracit-3 font-bold text-white" : "text-sivy hover:bg-antracit-2 hover:text-white"
            }`}
          >
            <Ikona width={19} height={19} className={aktivna ? "text-tyrkys" : ""} />
            {nazov}
            {sPoctami && (href === "/ulohy" || href === "/emaily") && (
              <Suspense fallback={null}>
                <Pocet href={href} />
              </Suspense>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Menu v hornej lište na mobile: vodorovné záložky. */
export function MenuHorne() {
  return <MenuHorneObsah cesta={usePathname()} />;
}

export function MenuHorneObsah({ cesta }: { cesta: string }) {
  const menu = useRef<HTMLElement>(null);
  // Otvorená stránka je v menu vždy vidieť, aj keď je až na konci.
  useEffect(() => {
    const m = menu.current;
    const a = m?.querySelector('[aria-current="page"]')?.getBoundingClientRect();
    if (!m || !a) return;
    const okraj = m.getBoundingClientRect();
    m.scrollLeft += a.left - okraj.left - (okraj.width - a.width) / 2;
  }, [cesta]);
  return (
    <nav ref={menu} aria-label="Hlavné menu" className="flex gap-5 overflow-x-auto px-5 text-[0.94rem] [scrollbar-width:none]">
      {SEKCIE.map(({ href, nazov }) => {
        const aktivna = jeAktivna(href, cesta);
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktivna ? "page" : undefined}
            className={`shrink-0 border-b-3 py-2.5 whitespace-nowrap ${aktivna ? "border-tyrkys font-bold text-white" : "border-transparent text-sivy"}`}
          >
            {nazov}
          </Link>
        );
      })}
    </nav>
  );
}
