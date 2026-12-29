import type { Metadata } from "next";
import { Suspense } from "react";

import { Hlavicka, Nacitavanie } from "@/components/ui";
import { CasZaznamu, UlohyZoZdroja } from "@/components/ulohy-zo-zdroja";
import { ZaradenieEmailu } from "@/components/zaradenie-emailu";
import { dekoduj, hrefKlient } from "@/lib/cesty";
import { nacitajEmail } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "E-mail" };

export default function EmailStranka({ params }: PageProps<"/email/[id]">) {
  return (
    <Suspense fallback={<Nacitavanie riadky={5} />}>
      <Obsah params={params} />
    </Suspense>
  );
}

async function Obsah({ params }: { params: PageProps<"/email/[id]">["params"] }) {
  const e = await nacitajEmail(dekoduj((await params).id));
  const zdroj = { typ: "email", id: e.id, nazov: e.predmet, klientId: e.klientId || undefined, klient: e.klient || undefined } as const;

  return (
    <>
      <Hlavicka
        drobky={
          e.klientId
            ? [{ nazov: "Klienti", href: "/klienti" }, { nazov: e.klient, href: hrefKlient(e.klientId) }, { nazov: "E-mail" }]
            : [{ nazov: "E-maily", href: "/emaily" }, { nazov: "Nezaradené", href: "/emaily?stav=nezaradene" }, { nazov: "E-mail" }]
        }
        nadpis={e.predmet}
      />
      <div className="grid grid-cols-1 gap-10 sm:gap-12 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-6 sm:space-y-7">
          <ZaradenieEmailu key={`${e.stav}-${e.klientId}`} e={e} />
          <article>
            <dl className="grid grid-cols-[5rem_1fr] gap-y-1 border-b border-linka pb-4 text-[0.94rem]">
              <dt className="text-tlmena">Od</dt>
              <dd className="wrap-anywhere">{e.od}</dd>
              {e.odoslany && (
                <>
                  <dt className="text-tlmena">Komu</dt>
                  <dd className="wrap-anywhere">{e.komu}</dd>
                </>
              )}
              <dt className="text-tlmena">{e.odoslany ? "Odoslaný" : "Prijatý"}</dt>
              <dd>{e.datum}</dd>
            </dl>
            <div className="mt-6 max-w-[68ch] leading-relaxed wrap-anywhere whitespace-pre-line">{e.text}</div>
          </article>
        </div>
        <aside className="space-y-10">
          <UlohyZoZdroja ulohy={e.ulohy} zdroj={zdroj} />
          <CasZaznamu zdroj={zdroj} zapisy={e.zapisy} ulohy={e.ulohy} />
        </aside>
      </div>
    </>
  );
}
