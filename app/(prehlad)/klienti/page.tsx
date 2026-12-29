import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { IkonaPlus } from "@/components/ikony";
import { Hlavicka, Nacitavanie, tlacidlo } from "@/components/ui";
import { ZoznamKlientov } from "@/components/zoznam-klientov";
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
  return (
    <>
      <Hlavicka
        nadpis="Klienti"
        akcieNaMobile="skryte"
        pomoc="Firmy, úrady a ľudia, s ktorými pracujeme. Každý môže mať viac e-mailov, celú doménu aj IČO."
        akcie={
          <Link href="/klienti/novy" className={tlacidlo.hlavne}>
            <IkonaPlus width={18} height={18} />
            Pridať klienta
          </Link>
        }
      />
      <ZoznamKlientov klienti={p.klienti} />
    </>
  );
}
