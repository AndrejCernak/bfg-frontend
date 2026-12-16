import type { Metadata } from "next";
import { Suspense } from "react";

import { type RiadokOsi, OsKlienta } from "@/components/os-klienta";
import { Cisla, Hlavicka, Nacitavanie, Sekcia, Stitok } from "@/components/ui";
import { dekoduj, hrefEmail, hrefHovor } from "@/lib/cesty";
import { sklon } from "@/lib/datum";
import Link from "next/link";

import { type KlientDetail, type Polozka, nacitajKlienta } from "@/lib/klient";
import { zapisCasu } from "@/lib/vykazy";
import { naUlohu } from "@/lib/zobrazenie";

export async function generateMetadata({ params }: PageProps<"/klient/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: dekoduj(id) };
}

export default function KlientStranka({ params }: PageProps<"/klient/[id]">) {
  return (
    <Suspense fallback={<Nacitavanie cisla riadky={8} />}>
      <Obsah params={params} />
    </Suspense>
  );
}

const pocet = (n: number, a: string, b: string, c: string) => `${n} ${sklon(n, a, b, c)}`;

function naRiadok(p: Polozka, klientId: string): RiadokOsi {
  const spolu = { id: p.id, mesiac: p.mesiac, den: p.den, cas: p.cas };
  switch (p.typ) {
    case "hovor": {
      const meta = [
        p.ktoVolal && `volal ${p.ktoVolal.toLowerCase()}`,
        p.poradcovia.join(", "),
        p.ulohy.length > 0 && `${pocet(p.ulohy.length, "úloha", "úlohy", "úloh")} v Trelle`,
      ].filter(Boolean);
      return {
        ...spolu,
        typ: "hovor",
        nazov: p.nazov,
        tlmeny: p.bezTemy,
        meta: meta.join(" · "),
        vpravo: p.zmeskany ? "Nezdvihnutý" : p.dlzka,
        varovanie: p.zmeskany,
        href: hrefHovor(klientId, p.id),
        trello: null,
      };
    }
    case "email":
      return {
        ...spolu,
        typ: "email",
        nazov: p.predmet,
        tlmeny: false,
        meta: [`od ${p.od}`, p.ulohy.length > 0 && `${pocet(p.ulohy.length, "úloha", "úlohy", "úloh")} v Trelle`]
          .filter(Boolean)
          .join(" · "),
        vpravo: "",
        varovanie: false,
        href: hrefEmail(klientId, p.id),
        trello: null,
      };
    case "uloha":
      return {
        ...spolu,
        typ: "uloha",
        nazov: p.nazov,
        tlmeny: false,
        meta: [p.riesitel ? `rieši ${p.riesitel}` : "nepridelená", p.termin && `termín ${p.termin}`].filter(Boolean).join(" · "),
        vpravo: "",
        varovanie: false,
        href: null,
        trello: p.trello,
      };
    case "spravy":
      return {
        ...spolu,
        typ: "spravy",
        nazov: `${pocet(p.pocet, "správa", "správy", "správ")} v chate`,
        tlmeny: false,
        meta: [
          p.odKlienta > 0 && `${p.odKlienta} od klienta`,
          p.odPoradcov > 0 && `${p.odPoradcov} od poradcu`,
          p.subory > 0 && pocet(p.subory, "súbor", "súbory", "súborov"),
        ]
          .filter(Boolean)
          .join(", "),
        vpravo: "",
        varovanie: false,
        href: null,
        trello: null,
      };
  }
}


function Poradcovia({ k }: { k: KlientDetail }) {
  return (
    <Sekcia nadpis="Poradcovia">
      {k.poradcovia.length === 0 ? (
        <p className="border-t border-linka py-3 text-tlmena">Klient zatiaľ nemá prideleného poradcu.</p>
      ) : (
        <ul className="border-t border-linka">
          {k.poradcovia.map((p) => (
            <li key={p.meno} className="border-b border-linka py-3">
              <p className="font-medium">{p.meno}</p>
              <p className="mt-0.5 text-sm text-tlmena">
                {pocet(p.hovory, "hovor", "hovory", "hovorov")}
                {p.hovory > 0 && ` (${p.casNaHovoroch})`} · {pocet(p.spravy, "správa", "správy", "správ")}
                {p.emaily > 0 && ` · ${pocet(p.emaily, "e-mail", "e-maily", "e-mailov")}`}
                {p.zapisane && ` · práca ${p.zapisane}`}
              </p>
              <p className="text-sm text-slaba">{p.posledny ? `Naposledy ${p.posledny}` : "Zatiaľ bez kontaktu"}</p>
            </li>
          ))}
        </ul>
      )}
    </Sekcia>
  );
}

async function Obsah({ params }: { params: PageProps<"/klient/[id]">["params"] }) {
  const { id } = await params;
  const [k, zapis] = await Promise.all([nacitajKlienta(dekoduj(id)), zapisCasu()]);
  const s = k.suhrn;

  return (
    <>
      <Hlavicka
        drobky={[{ nazov: "Klienti", href: "/klienti" }, { nazov: k.meno }]}
        nadpis={k.meno}
        stitok={k.znacka && <Stitok>{k.znacka}</Stitok>}
        popis={
          <p className="flex flex-col gap-x-2 sm:flex-row sm:flex-wrap">
            {k.email ? (
              <a href={`mailto:${k.email}`} className="text-znacka hover:underline hover:underline-offset-4">
                {k.email}
              </a>
            ) : (
              <span>Bez e-mailu</span>
            )}
            {s.prvyKontakt && (
              <span>
                <span className="hidden sm:inline">· </span>prvý kontakt {s.prvyKontakt}
              </span>
            )}
          </p>
        }
      />

      <Cisla
        polozky={[
          { nazov: "Posledný kontakt", hodnota: <span className="text-[1.15rem]">{s.poslednyKontakt}</span> },
          { nazov: "Hovory", hodnota: s.hovory, pozn: s.hovory > 0 ? `${s.casNaHovoroch} spolu` : undefined },
          { nazov: "E-maily", hodnota: s.emaily },
          { nazov: "Úlohy v Trelle", hodnota: s.ulohy },
          {
            nazov: "Odpracovaný čas",
            hodnota: s.odpracovane,
            pozn: s.zapisaneMin > 0 ? `z toho práca ${s.zapisane}` : "zatiaľ len hovory",
            href: `/vykazy?klient=${encodeURIComponent(k.id)}`,
          },
          { nazov: "Správy v chate", hodnota: s.spravy, pozn: s.spravy > 0 ? `${s.spravyOdKlienta} od klienta` : undefined },
        ]}
      />

      <div className="mt-10 grid grid-cols-1 gap-12 xl:grid-cols-[minmax(0,1fr)_17rem]">
        <OsKlienta riadky={k.polozky.map((p) => naRiadok(p, k.id))} ulohy={k.ulohy.map((u) => naUlohu(u, k.id))} zapis={zapis} />
        <aside className="space-y-3">
          <Poradcovia k={k} />
          <Link
            href={`/vykazy?klient=${encodeURIComponent(k.id)}`}
            className="inline-flex items-center gap-1 text-[0.94rem] text-znacka hover:underline hover:underline-offset-4"
          >
            {zapis ? "Zapísať čas a výkazy klienta" : "Výkazy času klienta"}
          </Link>
        </aside>
      </div>
    </>
  );
}
