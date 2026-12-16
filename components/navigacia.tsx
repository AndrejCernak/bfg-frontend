"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { IkonaEmail, IkonaHodiny, IkonaKlienti, IkonaPrehlad, IkonaTelefon, IkonaUloha } from "./ikony";

export const SEKCIE = [
  { href: "/", nazov: "Prehľad", Ikona: IkonaPrehlad },
  { href: "/klienti", nazov: "Klienti", Ikona: IkonaKlienti },
  { href: "/hovory", nazov: "Hovory", Ikona: IkonaTelefon },
  { href: "/emaily", nazov: "E-maily", Ikona: IkonaEmail },
  { href: "/ulohy", nazov: "Úlohy", Ikona: IkonaUloha },
  { href: "/vykazy", nazov: "Výkazy", Ikona: IkonaHodiny },
] as const;

function jeAktivna(href: string, cesta: string) {
  if (href === "/") return cesta === "/";
  if (href === "/klienti") return cesta.startsWith("/klienti") || cesta.startsWith("/klient/");
  return cesta.startsWith(href);
}

/** Bočné menu na počítači. */
export function MenuBocne() {
  return <MenuBocneObsah cesta={usePathname()} />;
}

export function MenuBocneObsah({ cesta }: { cesta: string }) {
  return (
    <nav aria-label="Hlavné menu" className="space-y-0.5">
      {SEKCIE.map(({ href, nazov, Ikona }) => {
        const aktivna = jeAktivna(href, cesta);
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktivna ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2 transition-colors ${
              aktivna
                ? "bg-white font-medium text-atrament shadow-[0_0_0_1px_var(--color-linka),0_1px_2px_rgba(0,0,0,0.04)]"
                : "text-tlmena hover:bg-black/[0.035] hover:text-atrament"
            }`}
          >
            <Ikona width={18} height={18} className={aktivna ? "text-znacka" : "text-slaba"} />
            {nazov}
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
  return (
    <nav aria-label="Hlavné menu" className="flex gap-4 overflow-x-auto px-5 text-[0.94rem] [scrollbar-width:none]">
      {SEKCIE.map(({ href, nazov }) => {
        const aktivna = jeAktivna(href, cesta);
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktivna ? "page" : undefined}
            className={`shrink-0 border-b-2 py-2.5 whitespace-nowrap ${
              aktivna ? "border-znacka font-medium text-atrament" : "border-transparent text-tlmena"
            }`}
          >
            {nazov}
          </Link>
        );
      })}
    </nav>
  );
}
