import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FilterReportu, Stiahnut } from "@/components/filtre";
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
      <Hlavicka nadpis="Reporty" popis={ROZPISY.find((x) => x.id === r.rozpis)?.popis} akcie={n > 0 && <Stiahnut zaklad="/reporty/export" parametre={parametre} />} />

      <nav aria-label="Rozpis reportu" className="mb-6 flex gap-6 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-linka-silna)] [scrollbar-width:none]">
        {ROZPISY.map((x) => (
          <Link
            key={x.id}
            href={`/reporty?${new URLSearchParams({ od: r.od, do: r.do, rozpis: x.id, ...(r.poradca && { poradca: r.poradca }), ...(r.osoba && { osoba: r.osoba }) })}`}
            aria-current={x.id === r.rozpis ? "page" : undefined}
            className={`shrink-0 border-b-3 pb-2.5 whitespace-nowrap transition-colors ${x.id === r.rozpis ? "border-tyrkys font-bold" : "border-transparent text-tlmena hover:text-atrament"}`}
          >
            {x.nazov}
          </Link>
        ))}
      </nav>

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
        <div className="overflow-x-auto rounded-karta border border-linka-silna">
          <table className="w-full border-collapse text-[0.94rem]">
            <thead>
              <tr className="bg-antracit text-white">
                {r.stlpce.map((s) => (
                  <th key={s.kluc} scope="col" className={`px-4 py-3 whitespace-nowrap ${vpravo(s.typ)}`}>
                    {s.nazov}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.riadky.slice(0, NAJVIAC).map((x, i) => (
                <tr key={i} className="border-b border-linka last:border-0 hover:bg-mata/60">
                  {r.stlpce.map((s, j) => (
                    <td key={s.kluc} className={`px-4 py-2.5 ${vpravo(s.typ)} ${s.typ === "text" ? "min-w-32" : "whitespace-nowrap"} ${j === 0 ? "font-bold" : ""}`}>
                      {hodnota(x[s.kluc], s.typ)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {Object.keys(r.sucty).length > 0 && (
              <tfoot>
                <tr className="border-t border-linka-silna bg-mata font-bold">
                  {r.stlpce.map((s, i) => (
                    <td key={s.kluc} className={`px-4 py-3 whitespace-nowrap ${vpravo(s.typ)}`}>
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
