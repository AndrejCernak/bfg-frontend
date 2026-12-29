import Link from "next/link";
import { Suspense } from "react";

import { IkonaVon } from "@/components/ikony";
import { Logo } from "@/components/logo";
import { MenuBocne, MenuBocneObsah, MenuDole, MenuDoleObsah } from "@/components/navigacia";
import { OknaWebu } from "@/components/okna";
import { nacitajJa } from "@/lib/ja";

async function Meno() {
  return <p className="min-w-0 truncate text-sm text-sivy">{(await nacitajJa()).meno}</p>;
}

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

        {/* Mobil: hore len logo a kto je prihlásený, menu je dole pri palci. Pri posúvaní odíde z obrazovky;
            sticky je tu preto, aby Safari na iPhone zafarbilo aj pás s hodinami. */}
        <header className="sticky -top-28 flex items-center justify-between gap-6 bg-antracit pt-[max(0.8rem,env(safe-area-inset-top))] pr-[calc(1.25rem+env(safe-area-inset-right))] pb-3 pl-[calc(1.25rem+env(safe-area-inset-left))] sm:pr-[calc(2rem+env(safe-area-inset-right))] sm:pl-[calc(2rem+env(safe-area-inset-left))] lg:hidden">
          <Link href="/" aria-label="Babylo – prehľad" className="shrink-0">
            <Logo svetle sirka={122} />
          </Link>
          <Suspense fallback={null}>
            <Meno />
          </Suspense>
        </header>

        <main className="min-w-0 flex-1 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
          <div className="mx-auto w-full max-w-7xl px-5 pt-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-8 sm:pt-7 lg:px-10 lg:pt-10 lg:pb-24">{children}</div>
        </main>

        <Suspense fallback={<MenuDoleObsah cesta="" />}>
          <MenuDole />
        </Suspense>
      </div>
    </OknaWebu>
  );
}
