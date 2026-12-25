import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { IkonaEmail, IkonaVpravo } from "@/components/ikony";
import { NovaUlohaTlacidlo, ZapisatCas } from "@/components/okna";
import { Cisla, Hlavicka, Nacitavanie, OdkazDalej, Prazdne, Sekcia, Typ, zoznam } from "@/components/ui";
import { RiadkyUloh } from "@/components/zoznam-uloh";
import { dnesnyDatum, sklon } from "@/lib/datum";
import { nacitajJa } from "@/lib/ja";
import { nacitajPrehlad } from "@/lib/klient";
import { nacitajUlohy } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "Prehľad" };

export default function PrehladStranka() {
  return (
    <Suspense fallback={<Nacitavanie cisla riadky={8} />}>
      <Obsah />
    </Suspense>
  );
}

async function Obsah() {
  const [ja, p, aktivne] = await Promise.all([nacitajJa(), nacitajPrehlad(), nacitajUlohy({ stav: "Aktívna" })]);
  const s = p.suhrn;
  // Poradca vidí svoje úlohy, vedenie tie, ktoré treba rozdeliť. Najprv tie s najbližším termínom.
  const ulohy = aktivne
    .filter((u) => (ja.poradca ? u.riesitelId === ja.poradca : !u.riesitelId))
    .sort((a, b) => (a.termin || "9999").localeCompare(b.termin || "9999"));
  const naRozdelenie = aktivne.filter((u) => !u.riesitelId).length;

  return (
    <>
      <Hlavicka
        nadpis={`Dobrý deň, ${ja.meno.split(" ")[0]}`}
        popis={dnesnyDatum()}
        akcie={
          <>
            <ZapisatCas vzhlad="vedlajsie" ciel={{}} />
            <NovaUlohaTlacidlo />
          </>
        }
      />

      {ja.nezaradene > 0 && (
        <Link href="/emaily?stav=nezaradene" className="mb-6 flex items-center gap-4 rounded-karta bg-antracit px-5 py-4 text-white transition-colors hover:bg-antracit-2">
          <IkonaEmail className="shrink-0 text-tyrkys" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold">
              {ja.nezaradene} {sklon(ja.nezaradene, "e-mail čaká", "e-maily čakajú", "e-mailov čaká")} na zaradenie
            </span>
            <span className="text-sm text-sivy">Odosielateľa zatiaľ nepoznáme. Vyberte, ku ktorému klientovi patrí.</span>
          </span>
          <IkonaVpravo className="shrink-0 text-tyrkys" />
        </Link>
      )}

      <Cisla
        polozky={[
          { nazov: "Aktívne úlohy", hodnota: aktivne.length, pozn: naRozdelenie ? `${naRozdelenie} na rozdelenie` : "všetky rozdelené", href: "/ulohy" },
          { nazov: "Hovory", hodnota: s.hovory, pozn: `${s.casNaHovoroch} za 30 dní`, href: "/hovory" },
          { nazov: "E-maily", hodnota: s.emaily, pozn: "za 30 dní", href: "/emaily" },
          { nazov: "Správy v chate", hodnota: s.spravy, pozn: "za 30 dní", href: "/reporty" },
        ]}
      />

      <div className="mt-12 grid grid-cols-1 gap-12 xl:grid-cols-2">
        <Sekcia nadpis={ja.poradca ? "Moje úlohy" : "Úlohy na rozdelenie"} pocet={ulohy.length} akcia={<OdkazDalej href="/ulohy">Nástenka</OdkazDalej>}>
          {ulohy.length === 0 ? (
            <div className="border-t border-linka">
              <Prazdne>{ja.poradca ? "Nemáte žiadnu aktívnu úlohu." : "Všetky úlohy sú rozdelené."}</Prazdne>
            </div>
          ) : (
            <RiadkyUloh ulohy={ulohy.slice(0, 8)} />
          )}
        </Sekcia>

        <Sekcia nadpis="Posledné hovory a e-maily">
          {p.posledne.length === 0 ? (
            <div className="border-t border-linka">
              <Prazdne>Zatiaľ žiadna komunikácia.</Prazdne>
            </div>
          ) : (
            <ul className={zoznam.obal}>
              {p.posledne.map((a) => (
                <li key={`${a.typ}-${a.id}`}>
                  <Link href={a.href} className="flex items-center gap-4 border-b border-linka px-3 py-3.5 transition-colors hover:bg-mata/60">
                    <span className="min-w-0 flex-1">
                      <span className={`block leading-snug ${a.bezTemy ? "text-tlmena" : "font-bold"}`}>{a.nazov}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-tlmena">
                        <Typ typ={a.typ} />
                        <span>· {a.klient}</span>
                        <span>
                          · {a.den} {a.cas}
                        </span>
                        {a.pozn && <span>· {a.pozn}</span>}
                      </span>
                    </span>
                    <IkonaVpravo width={16} height={16} className="shrink-0 text-petrol" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Sekcia>
      </div>
    </>
  );
}
