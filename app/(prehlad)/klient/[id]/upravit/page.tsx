import type { Metadata } from "next";
import { Suspense } from "react";

import { FormularKlienta } from "@/components/formular-klienta";
import { Hlavicka, Nacitavanie } from "@/components/ui";
import { dekoduj, hrefKlient } from "@/lib/cesty";
import { nacitajUdaje } from "@/lib/klient";

export const metadata: Metadata = { title: "Upraviť klienta" };

export default function UpravitKlientaStranka({ params }: PageProps<"/klient/[id]/upravit">) {
  return (
    <Suspense fallback={<Nacitavanie riadky={5} />}>
      <Obsah params={params} />
    </Suspense>
  );
}

async function Obsah({ params }: { params: PageProps<"/klient/[id]/upravit">["params"] }) {
  const udaje = await nacitajUdaje(dekoduj((await params).id));
  return (
    <>
      <Hlavicka
        drobky={[{ nazov: "Klienti", href: "/klienti" }, { nazov: udaje.nazov, href: hrefKlient(udaje.id) }, { nazov: "Upraviť" }]}
        nadpis="Upraviť klienta"
      />
      <FormularKlienta udaje={udaje} />
    </>
  );
}
