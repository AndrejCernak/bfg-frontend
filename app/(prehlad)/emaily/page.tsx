import type { Metadata } from "next";
import { Suspense } from "react";

import { Hlavicka, Nacitavanie } from "@/components/ui";
import { ZoznamEmailov } from "@/components/zoznam-emailov";
import { nacitajEmaily } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "E-maily" };

export default function EmailyStranka() {
  return (
    <Suspense fallback={<Nacitavanie riadky={10} />}>
      <Obsah />
    </Suspense>
  );
}

async function Obsah() {
  const emaily = await nacitajEmaily();
  return (
    <>
      <Hlavicka nadpis="E-maily" popis="E-maily, ktoré klienti poslali do firemnej schránky." />
      <ZoznamEmailov emaily={emaily} />
    </>
  );
}
