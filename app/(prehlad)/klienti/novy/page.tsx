import type { Metadata } from "next";
import { Suspense } from "react";

import { FormularKlienta } from "@/components/formular-klienta";
import { Hlavicka, Nacitavanie } from "@/components/ui";
import { nacitajUdaje } from "@/lib/klient";
import { nacitajEmail } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "Nový klient" };

export default function NovyKlientStranka({ searchParams }: PageProps<"/klienti/novy">) {
  return (
    <Suspense fallback={<Nacitavanie riadky={5} />}>
      <Obsah searchParams={searchParams} />
    </Suspense>
  );
}

async function Obsah({ searchParams }: { searchParams: PageProps<"/klienti/novy">["searchParams"] }) {
  const { z } = await searchParams;
  // Z nezaradeného e-mailu (?z=ID) sa predvyplní jeho doména, pri verejnej schránke presná adresa.
  const [udaje, email] = await Promise.all([nacitajUdaje(), typeof z === "string" && z ? nacitajEmail(z) : null]);
  const zEmailu = email?.zapamatatDomenu
    ? [{ typ: "Doména", hodnota: email.zapamatatDomenu }]
    : email?.zapamatatAdresu
      ? [{ typ: "E-mail", hodnota: email.od }]
      : [];
  return (
    <>
      <Hlavicka drobky={[{ nazov: "Klienti", href: "/klienti" }, { nazov: "Nový klient" }]} nadpis="Nový klient" />
      <FormularKlienta udaje={{ ...udaje, identifikatory: zEmailu }} />
    </>
  );
}
