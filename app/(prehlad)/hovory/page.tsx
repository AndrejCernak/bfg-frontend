import type { Metadata } from "next";
import { Suspense } from "react";

import { Hlavicka, Nacitavanie } from "@/components/ui";
import { ZoznamHovorov } from "@/components/zoznam-hovorov";
import { nacitajHovory } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "Hovory" };

export default function HovoryStranka() {
  return (
    <Suspense fallback={<Nacitavanie riadky={10} />}>
      <Obsah />
    </Suspense>
  );
}

async function Obsah() {
  const hovory = await nacitajHovory();
  return (
    <>
      <Hlavicka
        nadpis="Hovory"
        popis="Hovory poradcov s klientmi. Kliknutím otvoríte zhrnutie, ktoré z hovoru pripravil AI zapisovateľ."
      />
      <ZoznamHovorov hovory={hovory} />
    </>
  );
}
