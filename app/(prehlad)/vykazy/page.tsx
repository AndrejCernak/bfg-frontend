import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FilterVykazov, Stiahnut } from "@/components/filtre";
import { IkonaVpravo } from "@/components/ikony";
import { ZapisatCas } from "@/components/okna";
import { BODKA, Cisla, Hlavicka, Nacitavanie, Prazdne, Sekcia, Typ, odkaz } from "@/components/ui";
import { ZmazatZapis } from "@/components/zmazat-zapis";
import { sklon } from "@/lib/datum";
import { type DenVykazu, type SuhrnRiadok, nacitajVykazy } from "@/lib/vykazy";

export const metadata: Metadata = { title: "Výkazy času" };

type Hladanie = { mesiac?: string; poradca?: string; klient?: string };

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
  const v = await nacitajVykazy(f);
  const filter = { mesiac: v.mesiac.kluc, poradca: v.poradca || undefined, klient: v.klient || undefined };

  return (
    <>
      <Hlavicka
        nadpis="Výkazy času"
        pomoc="Hovory s klientmi sa rátajú samé. Ostatnú prácu si každý zapíše tu alebo priamo pri úlohe či e-maile."
        akcie={
          <>
            <Stiahnut zaklad="/vykazy/export" parametre={filter} vedlajsie />
            <span className="hidden sm:contents">
              <ZapisatCas vzhlad="hlavne" ciel={{ klientId: v.klient || undefined, poradcaId: v.poradca || undefined }} />
            </span>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <nav aria-label="Mesiac" className="flex items-center gap-1 max-sm:w-full max-sm:justify-between max-sm:rounded-full max-sm:bg-mata max-sm:p-1">
          <Link
            href={adresa({ ...filter, mesiac: v.mesiac.predosly })}
            className="rounded-full p-2 text-petrol hover:bg-mata hover:text-atrament active:bg-white"
            aria-label="Predošlý mesiac"
          >
            <IkonaVpravo width={18} height={18} className="rotate-180" />
          </Link>
          <h2 className="min-w-[9.5rem] text-center text-[1.05rem] font-bold">{v.mesiac.nazov}</h2>
          {v.mesiac.dalsi ? (
            <Link
              href={adresa({ ...filter, mesiac: v.mesiac.dalsi })}
              className="rounded-full p-2 text-petrol hover:bg-mata hover:text-atrament active:bg-white"
              aria-label="Ďalší mesiac"
            >
              <IkonaVpravo width={18} height={18} />
            </Link>
          ) : (
            <span className="p-2 text-sivy" aria-hidden>
              <IkonaVpravo width={18} height={18} />
            </span>
          )}
        </nav>
        <FilterVykazov mesiac={v.mesiac.kluc} poradca={v.poradca} klient={v.klient} />
      </div>

      <Cisla
        polozky={[
          { nazov: "Spolu", hodnota: v.suhrn.spolu, pozn: v.poradca || "všetci poradcovia" },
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

      <div className="mt-8 grid grid-cols-1 gap-12 sm:mt-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-label="Záznamy">
          {v.dni.length === 0 ? (
            <div className="border-t border-linka">
              <Prazdne>V mesiaci {v.mesiac.nazov.toLowerCase()} tu zatiaľ nie je žiadny čas.</Prazdne>
            </div>
          ) : (
            <div className="space-y-8">
              {v.dni.map((d) => (
                <Den key={d.datum} den={d} sPoradcom={!v.poradca} />
              ))}
            </div>
          )}
        </section>
        <aside className="space-y-10">
          {!v.poradca && <Suhrn nadpis="Podľa poradcov" riadky={v.poPoradcoch} />}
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
        <h3 className="font-bold">{den.nadpis}</h3>
        <span className="text-tlmena">{den.trvanie}</span>
      </div>
      <ul>
        {den.riadky.map((r) => (
          <li key={r.kluc} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-linka py-3 sm:gap-x-6">
            <div className="min-w-0">
              <p className="leading-snug font-bold">
                {r.href ? (
                  <Link href={r.href} className={odkaz}>
                    {r.nazov}
                  </Link>
                ) : (
                  r.nazov
                )}
              </p>
              {r.popis && <p className="text-[0.94rem] text-tlmena">{r.popis}</p>}
              <p className="mt-1 text-sm text-tlmena">
                {r.typ && (
                  <>
                    <Typ typ={r.typ} />
                    {BODKA}
                  </>
                )}
                {r.klientHref ? (
                  <Link href={r.klientHref} className="transition-colors hover:text-petrol">
                    {r.klient}
                  </Link>
                ) : (
                  r.klient
                )}
                {sPoradcom && BODKA + r.poradca.replaceAll(" ", "\u00a0")}
                {r.automaticky && `${BODKA}rátané\u00a0z\u00a0hovoru`}
                {r.zapisal && `${BODKA}zapísal(a) ${r.zapisal}`}
              </p>
            </div>
            <div className="text-right">
              <p className="font-bold whitespace-nowrap">{r.trvanie}</p>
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
                  <Link href={r.href} className="min-w-0 truncate font-bold transition-colors hover:text-petrol">
                    {r.nazov}
                  </Link>
                ) : (
                  <span className="min-w-0 truncate font-bold">{r.nazov}</span>
                )}
                <span className="font-bold whitespace-nowrap">{r.spolu}</span>
              </div>
              <p className="text-sm text-tlmena">
                práca {r.zapisane} · hovory {r.hovory}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Sekcia>
  );
}
