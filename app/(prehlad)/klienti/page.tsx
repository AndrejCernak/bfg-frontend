import type { Metadata } from "next";
import { Suspense } from "react";

import { Hlavicka, Nacitavanie } from "@/components/ui";
import { ZoznamKlientov } from "@/components/zoznam-klientov";
import { sklon } from "@/lib/datum";
import { nacitajPrehlad } from "@/lib/klient";

export const metadata: Metadata = { title: "Klienti" };

export default function KlientiStranka() {
  return (
    <Suspense fallback={<Nacitavanie riadky={8} />}>
      <Obsah />
    </Suspense>
  );
}

async function Obsah() {
  const p = await nacitajPrehlad();
  const n = p.klienti.length;
  return (
    <>
      <Hlavicka
        nadpis="Klienti"
        popis={`${n} ${sklon(n, "klient", "klienti", "klientov")}. Kliknutím na klienta uvidíte všetku komunikáciu s ním.`}
      />
      <ZoznamKlientov klienti={p.klienti} />
    </>
  );
}
