import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Diktaty } from "@/components/diktaty";
import { Cisla, Hlavicka, Nacitavanie } from "@/components/ui";
import { UlohyZoZdroja } from "@/components/ulohy-zo-zdroja";
import { dekoduj, hrefHovor } from "@/lib/cesty";
import { nacitajInternyHovor } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "Hovor medzi poradcami" };

/** Hovor medzi poradcami. Hovor s klientom má stránku pri klientovi. */
export default function InternyHovorStranka({ params }: PageProps<"/hovor/[id]">) {
  return (
    <Suspense fallback={<Nacitavanie cisla riadky={4} />}>
      <Obsah params={params} />
    </Suspense>
  );
}

async function Obsah({ params }: { params: PageProps<"/hovor/[id]">["params"] }) {
  const h = await nacitajInternyHovor(dekoduj((await params).id));
  if (h.klientId) redirect(hrefHovor(h.klientId, h.id));

  return (
    <>
      <Hlavicka
        drobky={[{ nazov: "Hovory", href: "/hovory" }, { nazov: "Medzi poradcami" }]}
        nadpis={<span className={h.bezTemy ? "text-tlmena" : ""}>{h.nazov}</span>}
        popis={h.datum}
      />

      <Cisla
        polozky={[
          { nazov: "Dĺžka hovoru", hodnota: h.zmeskany ? <span className="text-varovanie">Nezdvihnutý</span> : h.dlzka },
          { nazov: "Poradcovia", hodnota: <span className="text-[1.05rem] sm:text-[1.15rem]">{h.poradcovia.join(", ") || "–"}</span> },
          { nazov: "Úlohy z hovoru", hodnota: h.ulohy.length },
        ]}
      />

      <div className="grid grid-cols-1 gap-10 sm:gap-12 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {h.diktaty.length > 0 ? (
          <Diktaty diktaty={h.diktaty} />
        ) : (
          <p className="mt-10 self-start rounded-karta bg-mata px-5 py-4 text-tlmena sm:mt-12">Po tomto hovore si nikto nič nenadiktoval.</p>
        )}
        <aside className="xl:mt-12">
          <UlohyZoZdroja ulohy={h.ulohy} zdroj={{ typ: "hovor", id: h.id, nazov: h.nazov }} />
        </aside>
      </div>
    </>
  );
}
