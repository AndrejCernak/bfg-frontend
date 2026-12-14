import Link from "next/link";

import { odhlasit } from "@/app/actions";
import { IkonaVon } from "@/components/ikony";
import { Logo } from "@/components/logo";

export default function PrehladLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-linka bg-karta/80 backdrop-blur supports-[backdrop-filter]:bg-karta/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="rounded-xl" aria-label="Prehľad klientov – úvod">
            <Logo />
          </Link>
          <form action={odhlasit}>
            <button
              type="submit"
              aria-label="Odhlásiť sa"
              className="plynulo inline-flex items-center gap-2 rounded-xl border border-linka-silna px-3.5 py-2.5 font-medium whitespace-nowrap text-atrament hover:bg-papier sm:px-4"
            >
              <IkonaVon width={20} height={20} />
              Odhlásiť<span className="hidden sm:inline"> sa</span>
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-20 sm:px-8 sm:pt-10">{children}</main>
    </>
  );
}
