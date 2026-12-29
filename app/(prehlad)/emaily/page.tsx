import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Hlavicka, Nacitavanie } from "@/components/ui";
import { ZoznamEmailov } from "@/components/zoznam-emailov";
import { nacitajJa } from "@/lib/ja";
import { type StavEmailov, nacitajEmaily } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "E-maily" };

export default function EmailyStranka({ searchParams }: PageProps<"/emaily">) {
  return (
    <Suspense fallback={<Nacitavanie riadky={10} />}>
      <Obsah searchParams={searchParams} />
    </Suspense>
  );
}

const ZALOZKY: { stav: StavEmailov; nazov: string; href: string }[] = [
  { stav: "zaradene", nazov: "Zaradené", href: "/emaily" },
  { stav: "nezaradene", nazov: "Nezaradené", href: "/emaily?stav=nezaradene" },
  { stav: "skryte", nazov: "Skryté", href: "/emaily?stav=skryte" },
];

async function Obsah({ searchParams }: { searchParams: PageProps<"/emaily">["searchParams"] }) {
  const q = (await searchParams).stav;
  const stav: StavEmailov = q === "nezaradene" || q === "skryte" ? q : "zaradene";
  const [ja, emaily] = await Promise.all([nacitajJa(), nacitajEmaily(stav)]);
  return (
    <>
      <Hlavicka
        nadpis="E-maily"
        popis={
          stav === "nezaradene"
            ? "Odosielateľa týchto e-mailov zatiaľ nepoznáme. Otvorte e-mail a vyberte klienta, adresa sa môže zapamätať."
            : stav === "skryte" && "E-maily, ktoré nepatria žiadnemu klientovi."
        }
        pomoc={stav === "zaradene" && "E-maily z firemnej schránky, zaradené podľa odosielateľa."}
      />
      <nav aria-label="Zaradenie e-mailov" className="mb-4 flex rounded-full bg-mata p-1 sm:mb-5 sm:w-fit">
        {ZALOZKY.map((z) => (
          <Link
            key={z.stav}
            href={z.href}
            aria-current={z.stav === stav ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-center text-[0.94rem] whitespace-nowrap transition-colors pointer-coarse:py-2 max-sm:flex-auto max-sm:px-2.5 ${z.stav === stav ? "bg-antracit font-bold text-white" : "text-tlmena hover:text-atrament"}`}
          >
            {z.nazov}
            {z.stav === "nezaradene" && ja.nezaradene > 0 && (
              <span className={`ml-2 rounded-full px-1.5 py-0.5 text-xs font-bold ${stav === "nezaradene" ? "bg-tyrkys text-antracit" : "bg-white text-petrol"}`}>{ja.nezaradene}</span>
            )}
          </Link>
        ))}
      </nav>
      <ZoznamEmailov key={stav} emaily={emaily} stav={stav} />
    </>
  );
}
