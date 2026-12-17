import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { VyberPoradcu } from "@/components/filter-vykazov";
import { IkonaVpravo } from "@/components/ikony";
import { Cisla, Hlavicka, Nacitavanie, Prazdne, Sekcia, Typ, tlacidlo } from "@/components/ui";
import { FormularVykazu, ZmazatZapis } from "@/components/zapis-casu";
import { sklon } from "@/lib/datum";
import { type DenVykazu, type SuhrnRiadok, nacitajMoznosti, nacitajVykazy, zapisCasu } from "@/lib/vykazy";

export const metadata: Metadata = { title: "Výkazy času" };

type Hladanie = { mesiac?: string; poradca?: string; klient?: string; ciel?: string };

export default function VykazyStranka({ searchParams }: PageProps<"/vykazy">) {
  return (
    <Suspense fallback={<Nacitavanie cisla riadky={8} />}>
      <Obsah searchParams={searchParams as Promise<Hladanie>} />
    </Suspense>
  );
}

const jeden = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

function adresa(f: { mesiac: string; poradca?: string; klient?: string }, zaklad = "/vykazy") {
  const q = new URLSearchParams({ mesiac: f.mesiac });
  if (f.poradca) q.set("poradca", f.poradca);
  if (f.klient) q.set("klient", f.klient);
  return `${zaklad}?${q}`;
}

async function Obsah({ searchParams }: { searchParams: Promise<Hladanie> }) {
  const h = await searchParams;
  const f = { mesiac: jeden(h.mesiac), poradca: jeden(h.poradca), klient: jeden(h.klient) };
  const [v, zapis] = await Promise.all([nacitajVykazy(f), zapisCasu()]);
  const moznosti = zapis ? await nacitajMoznosti() : [];
  const filter = { mesiac: v.mesiac.kluc, poradca: v.poradca || undefined, klient: v.klient || undefined };
  const vsetciPoradcovia = v.ja.vedenie && !v.poradca;
  const menoPoradcu = v.poradcovia.find((p) => p.id === v.poradca)?.meno;

  return (
    <>
      <Hlavicka
        nadpis="Výkazy času"
        popis={
          v.ja.vedenie
            ? "Koľko času venovali poradcovia klientom. Hovory s klientmi sa rátajú samé, ostatnú prácu si poradcovia zapisujú k úlohám a e-mailom. Za poradcu ju môžete zapísať aj vy."
            : "Váš čas na klientoch. Hovory s klientmi sa rátajú samé, ostatnú prácu si zapíšte tu alebo priamo pri úlohe či e-maile."
        }
        akcie={
          <a href={adresa(filter, "/vykazy/export")} className={tlacidlo} download>
            Stiahnuť do Excelu
          </a>
        }
      />

      {zapis && (
        <section className="mb-10" aria-labelledby="zapis-nadpis">
          <h2 id="zapis-nadpis" className="mb-2 text-[1.05rem] font-semibold">
            {zapis.poradcovia && !zapis.ja ? "Zapísať čas za poradcu" : "Zapísať čas"}
          </h2>
          <FormularVykazu
            klienti={moznosti}
            zapis={zapis}
            klient={v.klient || undefined}
            ciel={jeden(h.ciel)}
            poradca={v.poradca || undefined}
          />
        </section>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <nav aria-label="Mesiac" className="flex items-center gap-1">
          <Link
            href={adresa({ ...filter, mesiac: v.mesiac.predosly })}
            className="rounded-md p-1.5 text-tlmena hover:bg-black/[0.04] hover:text-atrament"
            aria-label="Predošlý mesiac"
          >
            <IkonaVpravo width={18} height={18} className="rotate-180" />
          </Link>
          <h2 className="min-w-[9.5rem] text-center text-[1.05rem] font-semibold">{v.mesiac.nazov}</h2>
          {v.mesiac.dalsi ? (
            <Link
              href={adresa({ ...filter, mesiac: v.mesiac.dalsi })}
              className="rounded-md p-1.5 text-tlmena hover:bg-black/[0.04] hover:text-atrament"
              aria-label="Ďalší mesiac"
            >
              <IkonaVpravo width={18} height={18} />
            </Link>
          ) : (
            <span className="p-1.5 text-linka-silna" aria-hidden>
              <IkonaVpravo width={18} height={18} />
            </span>
          )}
        </nav>
        {v.ja.vedenie && (
          <VyberPoradcu poradcovia={v.poradcovia} vybrany={v.poradca} mesiac={v.mesiac.kluc} klient={v.klient} />
        )}
        {v.klient && (
          <span className="inline-flex items-center gap-2 rounded-md border border-linka bg-white py-1 pr-1.5 pl-3 text-[0.94rem]">
            Klient: <span className="font-medium">{v.klient}</span>
            <Link
              href={adresa({ ...filter, klient: undefined })}
              className="rounded px-1.5 text-slaba hover:bg-papier hover:text-atrament"
              aria-label="Zrušiť filter klienta"
            >
              ×
            </Link>
          </span>
        )}
      </div>

      <Cisla
        polozky={[
          { nazov: "Spolu", hodnota: v.suhrn.spolu, pozn: menoPoradcu ?? (vsetciPoradcovia ? "všetci poradcovia" : undefined) },
          {
            nazov: "Zapísaná práca",
            hodnota: v.suhrn.zapisane,
            pozn: `${v.suhrn.zapisov} ${sklon(v.suhrn.zapisov, "zápis", "zápisy", "zápisov")}`,
          },
          {
            nazov: "Hovory s klientmi",
            hodnota: v.suhrn.hovory,
            pozn: `${v.suhrn.hovorov} ${sklon(v.suhrn.hovorov, "hovor", "hovory", "hovorov")}, rátajú sa samé`,
          },
          { nazov: "Klienti", hodnota: v.suhrn.klientov },
        ]}
      />

      <div className="mt-10 grid grid-cols-1 gap-12 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-label="Záznamy">
          {v.dni.length === 0 ? (
            <div className="border-t border-linka">
              <Prazdne>V mesiaci {v.mesiac.nazov.toLowerCase()} tu zatiaľ nie je žiadny čas.</Prazdne>
            </div>
          ) : (
            <div className="space-y-8">
              {v.dni.map((d) => (
                <Den key={d.datum} den={d} sPoradcom={vsetciPoradcovia} />
              ))}
            </div>
          )}
        </section>
        <aside className="space-y-10">
          {vsetciPoradcovia && <Suhrn nadpis="Podľa poradcov" riadky={v.poPoradcoch} />}
          <Suhrn nadpis="Podľa klientov" riadky={v.poKlientoch} />
        </aside>
      </div>
    </>
  );
}

function Den({ den, sPoradcom }: { den: DenVykazu; sPoradcom: boolean }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 border-b border-linka-silna pb-2">
        <h3 className="font-semibold">{den.nadpis}</h3>
        <span className="text-tlmena tabular-nums">{den.trvanie}</span>
      </div>
      <ul>
        {den.riadky.map((r) => (
          <li key={r.kluc} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 border-b border-linka py-3">
            <div className="min-w-0">
              <p className="font-medium">
                {r.href ? (
                  r.externy ? (
                    <a href={r.href} target="_blank" rel="noreferrer" className="hover:text-znacka hover:underline hover:underline-offset-4">
                      {r.nazov}
                    </a>
                  ) : (
                    <Link href={r.href} className="hover:text-znacka hover:underline hover:underline-offset-4">
                      {r.nazov}
                    </Link>
                  )
                ) : (
                  r.nazov
                )}
              </p>
              {r.popis && <p className="text-[0.94rem] text-tlmena">{r.popis}</p>}
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-tlmena">
                {r.typ && (
                  <>
                    <Typ typ={r.typ} />
                    <span aria-hidden>·</span>
                  </>
                )}
                <Link href={r.klientHref} className="hover:text-atrament hover:underline hover:underline-offset-4">
                  {r.klient}
                </Link>
                {sPoradcom && (
                  <>
                    <span aria-hidden>·</span>
                    {r.poradca}
                  </>
                )}
                {r.automaticky && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="text-slaba">rátané z hovoru</span>
                  </>
                )}
                {r.zapisal && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="text-slaba">zapísal(a) {r.zapisal}</span>
                  </>
                )}
              </p>
            </div>
            <div className="text-right">
              <p className="font-medium whitespace-nowrap tabular-nums">{r.trvanie}</p>
              {r.mozeZmazat && <ZmazatZapis id={r.id} popis={`${r.trvanie} – ${r.nazov}`} />}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Suhrn({ nadpis, riadky }: { nadpis: string; riadky: SuhrnRiadok[] }) {
  return (
    <Sekcia nadpis={nadpis}>
      {riadky.length === 0 ? (
        <p className="border-t border-linka py-3 text-tlmena">Zatiaľ nič.</p>
      ) : (
        <ul className="border-t border-linka">
          {riadky.map((r) => (
            <li key={r.kluc} className="border-b border-linka py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                {r.href ? (
                  <Link href={r.href} className="min-w-0 truncate font-medium hover:underline hover:underline-offset-4">
                    {r.nazov}
                  </Link>
                ) : (
                  <span className="min-w-0 truncate font-medium">{r.nazov}</span>
                )}
                <span className="font-medium whitespace-nowrap tabular-nums">{r.spolu}</span>
              </div>
              <p className="text-sm text-slaba tabular-nums">
                práca {r.zapisane} · hovory {r.hovory}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Sekcia>
  );
}
