import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FilterReportu, Stiahnut } from "@/components/filtre";
import { Posuvne } from "@/components/posuvne";
import { Hlavicka, Nacitavanie, Prazdne } from "@/components/ui";
import { cas, datumKratko, dlzka, sklon } from "@/lib/datum";
import { type FilterReportu as Filter, type Hodnota, ROZPISY, type TypStlpca, nacitajReport, obdobieText } from "@/lib/report";

export const metadata: Metadata = { title: "Reporty" };

export default function ReportyStranka({ searchParams }: PageProps<"/reporty">) {
  return (
    <Suspense fallback={<Nacitavanie riadky={10} />}>
      <Obsah searchParams={searchParams} />
    </Suspense>
  );
}

const jeden = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

function hodnota(h: Hodnota, typ: TypStlpca) {
  if (h === null || h === undefined || h === "") return <span className="text-sivy">–</span>;
  if (typ === "trvanie") return Number(h) > 0 ? dlzka(Number(h)) : <span className="text-sivy">–</span>;
  if (typ === "datum") return `${datumKratko(String(h))} ${cas(String(h))}`;
  return h;
}

const prazdna = (h: Hodnota, typ: TypStlpca) => h === null || h === undefined || h === "" || (typ !== "text" && typ !== "datum" && !Number(h));

// Vzhľad riadku tabuľky na mobile.
const karta = "max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-4 max-sm:gap-y-2 max-sm:px-4 max-sm:py-3.5";
const nadpisKarty = "max-sm:col-span-2 max-sm:p-0 max-sm:text-left";
const udajKarty =
  "max-sm:min-w-0 max-sm:p-0 max-sm:text-left max-sm:wrap-anywhere max-sm:before:block max-sm:before:text-[0.8rem] max-sm:before:font-normal max-sm:before:text-tlmena max-sm:before:content-[attr(data-nazov)]";

/** Na obrazovke stačí prvých tisíc riadkov, súbor obsahuje všetky. */
const NAJVIAC = 1000;

async function Obsah({ searchParams }: { searchParams: PageProps<"/reporty">["searchParams"] }) {
  const q = await searchParams;
  const f: Filter = { od: jeden(q.od), do: jeden(q.do), rozpis: jeden(q.rozpis), poradca: jeden(q.poradca), osoba: jeden(q.osoba) };
  const r = await nacitajReport(f);
  const parametre = { od: r.od, do: r.do, rozpis: r.rozpis, poradca: r.poradca, osoba: r.osoba };
  const vpravo = (t: TypStlpca) => (t === "cislo" || t === "trvanie" ? "text-right" : "text-left");
  const n = r.riadky.length;

  return (
    <>
      <Hlavicka nadpis="Reporty" pomoc={ROZPISY.find((x) => x.id === r.rozpis)?.popis} akcie={n > 0 && <Stiahnut zaklad="/reporty/export" parametre={parametre} />} />

      <Posuvne vybrane={r.rozpis} role="navigation" aria-label="Rozpis reportu" className="mb-5 gap-5 shadow-[inset_0_-1px_0_var(--color-linka-silna)] sm:mb-6 sm:gap-6">
        {ROZPISY.map((x) => (
          <Link
            key={x.id}
            href={`/reporty?${new URLSearchParams({ od: r.od, do: r.do, rozpis: x.id, ...(r.poradca && { poradca: r.poradca }), ...(r.osoba && { osoba: r.osoba }) })}`}
            aria-current={x.id === r.rozpis ? "page" : undefined}
            className={`shrink-0 border-b-3 pt-1 pb-2.5 whitespace-nowrap transition-colors ${x.id === r.rozpis ? "border-tyrkys font-bold" : "border-transparent text-tlmena hover:text-atrament"}`}
          >
            {x.nazov}
          </Link>
        ))}
      </Posuvne>

      <FilterReportu parametre={parametre} osoby={r.osoby} obdobia={r.obdobia} sOsobou={r.rozpis !== "klienti"} />

      <div className="mb-2.5 flex items-baseline justify-between gap-4">
        <h2 className="text-[1.15rem] font-bold tracking-[-0.015em]">{obdobieText(r)}</h2>
        <p className="text-sm text-tlmena">
          {n} {sklon(n, "riadok", "riadky", "riadkov")}
        </p>
      </div>
      {n === 0 ? (
        <div className="border-t border-linka">
          <Prazdne>V tomto období tu nič nie je. Skúste dlhšie obdobie.</Prazdne>
        </div>
      ) : (
        // Na mobile je z každého riadku karta: prvý stĺpec je nadpis, ostatné majú popis nad hodnotou.
        <div className="overflow-x-auto rounded-karta border border-linka-silna">
          <table className="w-full border-collapse text-[0.94rem] max-sm:block">
            <thead className="max-sm:hidden">
              <tr className="bg-antracit text-white">
                {r.stlpce.map((s) => (
                  <th key={s.kluc} scope="col" className={`px-4 py-3 whitespace-nowrap ${vpravo(s.typ)}`}>
                    {s.nazov}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="max-sm:block">
              {r.riadky.slice(0, NAJVIAC).map((x, i) => (
                <tr key={i} className={`border-b border-linka last:border-0 hover:bg-mata/60 ${karta}`}>
                  {r.stlpce.map((s, j) => (
                    <td
                      key={s.kluc}
                      data-nazov={s.nazov}
                      className={`px-4 py-2.5 ${vpravo(s.typ)} ${s.typ === "text" ? "min-w-32" : "whitespace-nowrap"} ${j === 0 ? "font-bold" : ""} ${prazdna(x[s.kluc], s.typ) ? "max-sm:hidden" : j === 0 ? nadpisKarty : udajKarty}`}
                    >
                      {hodnota(x[s.kluc], s.typ)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {Object.keys(r.sucty).length > 0 && (
              <tfoot className="max-sm:block">
                <tr className={`border-t border-linka-silna bg-mata font-bold ${karta}`}>
                  {r.stlpce.map((s, i) => (
                    <td
                      key={s.kluc}
                      data-nazov={s.nazov}
                      className={`px-4 py-3 whitespace-nowrap ${vpravo(s.typ)} ${i === 0 ? nadpisKarty : s.kluc in r.sucty && !prazdna(r.sucty[s.kluc], s.typ) ? udajKarty : "max-sm:hidden"}`}
                    >
                      {i === 0 ? "Spolu" : s.kluc in r.sucty ? hodnota(r.sucty[s.kluc], s.typ) : ""}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
      {n > NAJVIAC && <p className="mt-3 text-sm text-tlmena">Zobrazených je prvých {NAJVIAC} riadkov. Stiahnutý súbor obsahuje všetky.</p>}
    </>
  );
}
