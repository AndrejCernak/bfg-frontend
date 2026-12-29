import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Diktaty } from "@/components/diktaty";
import { Cisla, Hlavicka, Nacitavanie } from "@/components/ui";
import { CasZaznamu, UlohyZoZdroja } from "@/components/ulohy-zo-zdroja";
import { dekoduj, hrefKlient } from "@/lib/cesty";
import { datumKratko } from "@/lib/datum";
import { type PolozkaHovor, nacitajKlienta } from "@/lib/klient";

export async function generateMetadata({ params }: PageProps<"/klient/[id]/hovor/[hovor]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Hovor · ${(await nacitajKlienta(dekoduj(id))).meno}` };
}

export default function HovorStranka({ params }: PageProps<"/klient/[id]/hovor/[hovor]">) {
  return (
    <Suspense fallback={<Nacitavanie cisla riadky={5} />}>
      <Obsah params={params} />
    </Suspense>
  );
}

function Zhrnutie({ h }: { h: PolozkaHovor }) {
  if (h.odseky.length === 0) {
    const sprava = h.zmeskany
      ? "Hovor nebol prijatý, preto k nemu nie je zhrnutie."
      : h.aiStav === "Čaká"
        ? "AI zapisovateľ zhrnutie ešte pripravuje. Skúste to o chvíľu znova."
        : h.aiStav === "Chyba"
          ? "Zhrnutie tohto hovoru sa nepodarilo vytvoriť."
          : "K tomuto hovoru nie je zhrnutie. AI zapisovateľ pri ňom nebol zapnutý.";
    return <p className="rounded-karta bg-mata px-5 py-4 text-tlmena">{sprava}</p>;
  }
  return (
    <div className="max-w-[68ch] space-y-5 text-[1.03rem] leading-relaxed">
      {h.odseky.map((o, i) => (
        <div key={i}>
          {o.nadpis && <h3 className="mb-1.5 font-bold">{o.nadpis}</h3>}
          {o.zoznam ? (
            <ul className="space-y-1.5">
              {o.riadky.map((r, j) => (
                <li key={j} className="relative pl-5 before:absolute before:top-[0.7em] before:left-1 before:size-1.5 before:rounded-[2px] before:bg-tyrkys">
                  {r}
                </li>
              ))}
            </ul>
          ) : (
            o.riadky.map((r, j) => <p key={j}>{r}</p>)
          )}
        </div>
      ))}
    </div>
  );
}

async function Obsah({ params }: { params: PageProps<"/klient/[id]/hovor/[hovor]">["params"] }) {
  const { id, hovor } = await params;
  const k = await nacitajKlienta(dekoduj(id));
  const h = k.hovory.find((x) => x.id === dekoduj(hovor));
  if (!h) notFound();

  const zdroj = { typ: "hovor", id: h.id, nazov: h.nazov, klientId: k.id, klient: k.meno } as const;
  const zapisy = k.vykazy
    .filter((v) => v.hovor === h.id)
    .map((v) => ({ id: v.id, poradca: v.poradca, datum: datumKratko(v.datum), trvanie: v.trvanie, popis: v.popis }));
  const ucastnici = h.konferencia ? h.ucastnici : [];
  return (
    <>
      <Hlavicka
        drobky={[
          { nazov: "Klienti", href: "/klienti" },
          { nazov: k.meno, href: hrefKlient(k.id) },
          { nazov: `Hovor ${datumKratko(h.datum)}` },
        ]}
        nadpis={<span className={h.bezTemy ? "text-tlmena" : ""}>{h.nazov}</span>}
        popis={h.datumDlho}
      />

      <Cisla
        polozky={[
          { nazov: "Dĺžka hovoru", hodnota: h.zmeskany ? <span className="text-varovanie">Nezdvihnutý</span> : h.dlzka },
          { nazov: "Volal", hodnota: h.ktoVolal || "–" },
          {
            nazov: h.konferencia ? "Účastníci" : h.poradcovia.length > 1 ? "Poradcovia" : "Poradca",
            hodnota: <span className="text-[1.05rem] sm:text-[1.15rem]">{(ucastnici.length ? ucastnici : h.poradcovia).join(", ") || "–"}</span>,
          },
          { nazov: "Úlohy z hovoru", hodnota: h.ulohy.length },
        ]}
      />

      <div className="mt-7 grid grid-cols-1 gap-10 sm:mt-10 sm:gap-12 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section>
          <h2 className="text-[1.15rem] font-bold tracking-[-0.015em]">Zhrnutie hovoru</h2>
          <p className="mt-0.5 mb-3.5 text-sm sm:mb-5 text-tlmena">Pripravil AI zapisovateľ priamo z hovoru.</p>
          <Zhrnutie h={h} />
          <Diktaty diktaty={h.diktaty} />
        </section>
        <aside className="space-y-10">
          <UlohyZoZdroja ulohy={h.ulohy} zdroj={zdroj} />
          <CasZaznamu zdroj={zdroj} zapisy={zapisy} ulohy={h.ulohy} sekundyHovoru={h.sekundy} />
        </aside>
      </div>
    </>
  );
}
