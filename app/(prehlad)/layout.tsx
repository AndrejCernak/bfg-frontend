import Link from "next/link";
import { Suspense } from "react";

import { IkonaVon } from "@/components/ikony";
import { Logo } from "@/components/logo";
import { MenuBocne, MenuBocneObsah, MenuHorne, MenuHorneObsah } from "@/components/navigacia";
import { OknaWebu } from "@/components/okna";
import { nacitajJa } from "@/lib/ja";

async function Prihlaseny() {
  const ja = await nacitajJa();
  return (
    <p className="px-3 pb-2 leading-snug">
      <span className="block font-bold text-white">{ja.meno}</span>
      <span className="text-sm text-sivy">{ja.poradca ? (ja.vedenie ? "Poradca, vedenie" : "Poradca") : "Vedenie firmy"}</span>
    </p>
  );
}

export default function PrehladLayout({ children }: { children: React.ReactNode }) {
  // Bez „await“: stránka sa vykreslí hneď a prihlásený sa doplní (číta ho useJa v <Suspense>).
  const ja = nacitajJa();
  return (
    <OknaWebu ja={ja}>
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Počítač: menu vľavo */}
        <aside className="sticky top-0 hidden h-screen w-62 shrink-0 flex-col overflow-y-auto bg-antracit px-3 py-6 lg:flex">
          <Link href="/" className="mb-8 block w-fit px-3" aria-label="Babylo – prehľad">
            <Logo svetle />
          </Link>
          <Suspense fallback={<MenuBocneObsah cesta="" />}>
            <MenuBocne />
          </Suspense>
          <div className="mt-auto border-t border-antracit-3 pt-4">
            <Suspense fallback={null}>
              <Prihlaseny />
            </Suspense>
            <form action="/odhlasenie" method="post">
              <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sivy transition-colors hover:bg-antracit-2 hover:text-white">
                <IkonaVon width={19} height={19} />
                Odhlásiť sa
              </button>
            </form>
          </div>
        </aside>

        {/* Mobil: lišta hore */}
        <header className="sticky top-0 z-10 bg-antracit lg:hidden">
          <div className="flex items-center justify-between px-5 pt-4 pb-1.5">
            <Link href="/" aria-label="Babylo – prehľad">
              <Logo svetle sirka={122} />
            </Link>
            <form action="/odhlasenie" method="post">
              <button type="submit" className="flex items-center gap-2 rounded-full px-2 py-1.5 text-sivy">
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
          <div className="mx-auto w-full max-w-7xl px-5 pt-7 pb-24 sm:px-8 lg:px-10 lg:pt-10">{children}</div>
        </main>
      </div>
    </OknaWebu>
  );
}
