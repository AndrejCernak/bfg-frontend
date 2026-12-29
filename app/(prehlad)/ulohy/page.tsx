import type { Metadata } from "next";
import { Suspense } from "react";

import { Nastenka } from "@/components/nastenka";
import { NovaUlohaTlacidlo } from "@/components/okna";
import { Hlavicka, Nacitavanie } from "@/components/ui";
import type { StavUlohy } from "@/lib/ulohy";
import { nacitajUlohy } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "Úlohy" };

const STAVY: Record<string, StavUlohy> = { dokoncene: "Dokončená", zrusene: "Zrušená" };

export default function UlohyStranka({ searchParams }: PageProps<"/ulohy">) {
  return (
    <Suspense fallback={<Nacitavanie riadky={8} />}>
      <Obsah searchParams={searchParams} />
    </Suspense>
  );
}

async function Obsah({ searchParams }: { searchParams: PageProps<"/ulohy">["searchParams"] }) {
  const stav = STAVY[String((await searchParams).stav ?? "")] ?? "Aktívna";
  const ulohy = await nacitajUlohy({ stav });
  return (
    <>
      <Hlavicka nadpis="Úlohy" akcieNaMobile="skryte" pomoc="Pripravuje ich AI z e-mailov a hovorov, pridať ich môže každý komukoľvek." akcie={<NovaUlohaTlacidlo />} />
      <Nastenka key={stav} ulohy={ulohy} stav={stav} />
    </>
  );
}
