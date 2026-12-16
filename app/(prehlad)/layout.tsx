import Link from "next/link";
import { Suspense } from "react";

import { odhlasit } from "@/app/actions";
import { IkonaNastenka, IkonaOdkaz, IkonaVon } from "@/components/ikony";
import { Logo } from "@/components/logo";
import { MenuBocne, MenuBocneObsah, MenuHorne, MenuHorneObsah } from "@/components/navigacia";
import { nacitajJa } from "@/lib/vykazy";

/** Kto je prihlásený (vedenie vidí všetkých, poradca svoj čas). */
async function Prihlaseny() {
  const ja = await nacitajJa();
  return (
    <p className="px-3 pb-3 text-sm leading-snug">
      <span className="block font-medium text-atrament">{ja.meno}</span>
      <span className="text-slaba">{ja.vedenie ? "Vedenie firmy" : "Poradca"}</span>
    </p>
  );
}

export default function PrehladLayout({ children }: { children: React.ReactNode }) {
  const trello = process.env.TRELLO_NASTENKA_URL;
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      {/* Počítač: menu vľavo */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-linka bg-papier px-3 py-5 lg:flex">
        <Link href="/" className="mb-7 rounded-md px-3 py-1" aria-label="Babylo – prehľad">
          <Logo />
        </Link>
        <Suspense fallback={<MenuBocneObsah cesta="" />}>
          <MenuBocne />
        </Suspense>
        <div className="mt-auto space-y-0.5 border-t border-linka pt-4">
          <Suspense fallback={null}>
            <Prihlaseny />
          </Suspense>
          {trello && (
            <a
              href={trello}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-md px-3 py-2 text-tlmena transition-colors hover:bg-black/[0.035] hover:text-atrament"
            >
              <IkonaNastenka width={18} height={18} className="text-slaba" />
              Nástenka v Trelle
              <IkonaOdkaz width={14} height={14} className="ml-auto text-slaba" />
            </a>
          )}
          <form action={odhlasit}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-tlmena transition-colors hover:bg-black/[0.035] hover:text-atrament"
            >
              <IkonaVon width={18} height={18} className="text-slaba" />
              Odhlásiť sa
            </button>
          </form>
        </div>
      </aside>

      {/* Mobil: lišta hore */}
      <header className="sticky top-0 z-10 border-b border-linka bg-white/95 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-5 pt-3 pb-1">
          <Link href="/" aria-label="Babylo – prehľad">
            <Logo />
          </Link>
          <form action={odhlasit}>
            <button type="submit" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-tlmena">
              <IkonaVon width={18} height={18} />
              Odhlásiť
            </button>
          </form>
        </div>
        <Suspense fallback={<MenuHorneObsah cesta="" />}>
          <MenuHorne />
        </Suspense>
      </header>

      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-5 pt-7 pb-20 sm:px-8 lg:px-12 lg:pt-10">{children}</div>
      </main>
    </div>
  );
}
