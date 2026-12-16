import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Hlavicka, Nacitavanie } from "@/components/ui";
import { CasZaznamu, UlohyZoZdroja } from "@/components/ulohy-zo-zdroja";
import { dekoduj, hrefKlient } from "@/lib/cesty";
import { datumKratko } from "@/lib/datum";
import { nacitajKlienta } from "@/lib/klient";
import { zapisCasu } from "@/lib/vykazy";

export async function generateMetadata({ params }: PageProps<"/klient/[id]/email/[email]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `E-mail · ${dekoduj(id)}` };
}

export default function EmailStranka({ params }: PageProps<"/klient/[id]/email/[email]">) {
  return (
    <Suspense fallback={<Nacitavanie riadky={5} />}>
      <Obsah params={params} />
    </Suspense>
  );
}

async function Obsah({ params }: { params: PageProps<"/klient/[id]/email/[email]">["params"] }) {
  const { id, email } = await params;
  const [k, zapis] = await Promise.all([nacitajKlienta(dekoduj(id)), zapisCasu()]);
  const e = k.emaily.find((x) => x.id === dekoduj(email));
  if (!e) notFound();

  return (
    <>
      <Hlavicka
        drobky={[
          { nazov: "Klienti", href: "/klienti" },
          { nazov: k.meno, href: hrefKlient(k.id) },
          { nazov: `E-mail ${datumKratko(e.datum)}` },
        ]}
        nadpis={e.predmet}
      />

      <div className="grid grid-cols-1 gap-12 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <article>
          <dl className="grid grid-cols-[5rem_1fr] gap-y-1 border-y border-linka py-3 text-[0.94rem]">
            <dt className="text-slaba">Od</dt>
            <dd>
              {e.od}
              {e.odEmail && e.odEmail !== e.od && <span className="text-tlmena"> &lt;{e.odEmail}&gt;</span>}
            </dd>
            <dt className="text-slaba">Prijatý</dt>
            <dd>{e.datumDlho}</dd>
          </dl>
          <div className="mt-6 max-w-[68ch] text-[1.03rem] leading-relaxed whitespace-pre-line">{e.text}</div>
        </article>
        <aside className="space-y-10">
          <UlohyZoZdroja ulohy={e.ulohy} zdroj="e-mailu" klientId={k.id} zapis={zapis} />
          <CasZaznamu k={k} typ="email" id={e.id} ulohy={e.ulohy} zapis={zapis} />
        </aside>
      </div>
    </>
  );
}
