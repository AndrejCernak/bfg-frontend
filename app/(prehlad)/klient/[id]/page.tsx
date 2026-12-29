import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { NovaUlohaTlacidlo, ZapisatCas } from "@/components/okna";
import { OsKlienta, type RiadokOsi } from "@/components/os-klienta";
import { Cisla, Hlavicka, Nacitavanie, OdkazDalej, Sekcia, Stitok, odkaz, spoj, tlacidlo } from "@/components/ui";
import { dekoduj, hrefEmail, hrefHovor, hrefKlient } from "@/lib/cesty";
import { sklon } from "@/lib/datum";
import { type KlientDetail, type Polozka, nacitajKlienta } from "@/lib/klient";

export async function generateMetadata({ params }: PageProps<"/klient/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: (await nacitajKlienta(dekoduj(id))).meno };
}

export default function KlientStranka({ params }: PageProps<"/klient/[id]">) {
  return (
    <Suspense fallback={<Nacitavanie cisla riadky={8} />}>
      <Obsah params={params} />
    </Suspense>
  );
}

const pocet = (n: number, a: string, b: string, c: string) => `${n} ${sklon(n, a, b, c)}`;

function naRiadok(p: Polozka, k: KlientDetail): RiadokOsi {
  const spolu = { id: p.id, mesiac: p.mesiac, den: p.den, cas: p.cas, tlmeny: false, vpravo: "", varovanie: false, href: null };
  const viacLudi = k.osoby.length > 1;
  switch (p.typ) {
    case "hovor":
      return {
        ...spolu,
        typ: "hovor",
        nazov: p.nazov,
        tlmeny: p.bezTemy,
        meta: spoj([
          viacLudi && p.osoba,
          p.ktoVolal && `volal ${p.ktoVolal.toLowerCase()}`,
          p.poradcovia.join(", "),
          p.ulohy.length > 0 && pocet(p.ulohy.length, "úloha", "úlohy", "úloh"),
        ]),
        vpravo: p.zmeskany ? "Nezdvihnutý" : p.dlzka,
        varovanie: p.zmeskany,
        href: hrefHovor(k.id, p.id),
      };
    case "email":
      return {
        ...spolu,
        typ: "email",
        nazov: p.predmet,
        meta: spoj([p.odoslany ? `odoslal(a) ${p.od}` : `od ${p.od}`, p.ulohy.length > 0 && pocet(p.ulohy.length, "úloha", "úlohy", "úloh")]),
        href: hrefEmail(p.id),
      };
    case "uloha":
      return {
        ...spolu,
        typ: "uloha",
        nazov: p.uloha.nazov,
        tlmeny: p.uloha.stav === "Zrušená",
        meta: spoj([p.uloha.stav.toLowerCase(), p.uloha.riesitel ? `rieši ${p.uloha.riesitel}` : "na rozdelenie", p.uloha.terminText && `termín ${p.uloha.terminText}`]),
        vpravo: p.uloha.cas,
      };
    case "spravy":
      return {
        ...spolu,
        typ: "spravy",
        nazov: `${pocet(p.pocet, "správa", "správy", "správ")} v chate`,
        meta: [p.odKlienta > 0 && `${p.odKlienta} od klienta`, p.odPoradcov > 0 && `${p.odPoradcov} od poradcu`, p.subory > 0 && pocet(p.subory, "súbor", "súbory", "súborov")]
          .filter(Boolean)
          .join(", "),
      };
  }
}

function OKlientovi({ k }: { k: KlientDetail }) {
  const prazdne = !k.kontext && k.identifikatory.length === 0;
  return (
    <Sekcia
      nadpis="O klientovi"
      akcia={
        <Link href={`${hrefKlient(k.id)}/upravit`} className={tlacidlo.male}>
          Upraviť
        </Link>
      }
    >
      <div className="space-y-4 border-t border-linka pt-3.5">
        {k.kontext && <p className="text-[0.94rem] whitespace-pre-line">{k.kontext}</p>}
        {prazdne && <p className="text-[0.94rem] text-tlmena">Doplňte, kto klient je a z akých adries píše. E-maily sa potom zaradia samé.</p>}
        {(k.identifikatory.length > 0 || k.osoby.length > 0) && (
          <dl className="space-y-1.5 text-[0.94rem]">
            {k.identifikatory.map((i) => (
              <div key={`${i.typ}-${i.hodnota}`} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2">
                <dt className="text-tlmena">{i.typ}</dt>
                <dd className="wrap-anywhere">{i.typ === "E-mail" ? <a href={`mailto:${i.hodnota}`} className={odkaz}>{i.hodnota}</a> : i.hodnota}</dd>
              </div>
            ))}
            {k.osoby.map((o) => (
              <div key={o.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2">
                <dt className="text-tlmena">V appke</dt>
                <dd className="wrap-anywhere">
                  {o.id}
                  {o.email && (
                    <a href={`mailto:${o.email}`} className={`block ${odkaz}`}>
                      {o.email}
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Sekcia>
  );
}

function Poradcovia({ k }: { k: KlientDetail }) {
  return (
    <Sekcia nadpis="Poradcovia">
      {k.poradcovia.length === 0 ? (
        <p className="border-t border-linka py-3 text-[0.94rem] text-tlmena">S klientom zatiaľ nikto nepracoval.</p>
      ) : (
        <ul className="border-t border-linka">
          {k.poradcovia.map((p) => (
            <li key={p.meno} className="border-b border-linka py-3">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{p.meno}</span>
                {p.zapisane && <span className="text-sm whitespace-nowrap">práca {p.zapisane}</span>}
              </p>
              <p className="mt-0.5 text-sm text-tlmena">
                {spoj([
                  p.hovory > 0 && `${pocet(p.hovory, "hovor", "hovory", "hovorov")} (${p.casNaHovoroch})`,
                  p.spravy > 0 && pocet(p.spravy, "správa", "správy", "správ"),
                  p.emaily > 0 && pocet(p.emaily, "e-mail", "e-maily", "e-mailov"),
                  p.posledny && `naposledy ${p.posledny}`,
                ]) || "Zatiaľ bez kontaktu"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Sekcia>
  );
}

async function Obsah({ params }: { params: PageProps<"/klient/[id]">["params"] }) {
  const { id } = await params;
  const k = await nacitajKlienta(dekoduj(id));
  const s = k.suhrn;
  const vykazy = `/vykazy?klient=${encodeURIComponent(k.id)}`;
  const info = (
    <div className="space-y-10">
      <OKlientovi k={k} />
      <div className="space-y-3">
        <Poradcovia k={k} />
        <OdkazDalej href={vykazy}>Výkazy času klienta</OdkazDalej>
      </div>
    </div>
  );

  return (
    <>
      <Hlavicka
        drobky={[{ nazov: "Klienti", href: "/klienti" }, { nazov: k.meno }]}
        nadpis={k.meno}
        stitok={k.znacka && <Stitok druh="tlmeny">{k.znacka}</Stitok>}
        popis={`Posledný kontakt: ${s.poslednyKontakt.toLowerCase()}${s.prvyKontakt ? `, prvý\u00a0${s.prvyKontakt.replaceAll(" ", "\u00a0")}` : ""}`}
        akcieNaMobile="pod"
        akcie={
          <>
            <ZapisatCas vzhlad="vedlajsie" ciel={{ klientId: k.id }} />
            <NovaUlohaTlacidlo navrh={{ klientId: k.id }} />
          </>
        }
      />

      <Cisla
        polozky={[
          { nazov: "Aktívne úlohy", hodnota: s.aktivne, pozn: `${s.ulohy} spolu` },
          { nazov: "Odpracovaný čas", hodnota: s.odpracovane, pozn: s.zapisaneMin > 0 ? `z toho práca ${s.zapisane}` : s.hovory > 0 ? "zatiaľ len hovory" : undefined, href: vykazy },
          { nazov: "Hovory", hodnota: s.hovory, pozn: s.hovory > 0 ? `${s.casNaHovoroch} spolu` : undefined, lenPocitac: true },
          { nazov: "E-maily", hodnota: s.emaily, lenPocitac: true },
          { nazov: "Správy v chate", hodnota: s.spravy, pozn: s.spravy > 0 ? `${s.spravyOdKlienta} od klienta` : undefined, lenPocitac: true },
        ]}
      />

      <div className="mt-7 grid grid-cols-1 gap-12 sm:mt-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <OsKlienta riadky={k.polozky.map((p) => naRiadok(p, k))} ulohy={k.ulohy} info={info} />
        <aside className="hidden xl:block">{info}</aside>
      </div>
    </>
  );
}
