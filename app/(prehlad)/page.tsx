import Link from "next/link";
import { Suspense } from "react";

import { Dlazdica, farbaIkony } from "@/components/dlazdica";
import { IkonaEmail, IkonaNastenka, IkonaOdkaz, IkonaSpravy, IkonaTelefon, IkonaUloha, ikonaPodlaTypu } from "@/components/ikony";
import { ZoznamKlientov } from "@/components/zoznam-klientov";
import { datumDlho, teraz } from "@/lib/datum";
import { nacitajPrehlad } from "@/lib/klient";

export default function Uvod() {
  return (
    <Suspense fallback={<Nacitavam />}>
      <UvodObsah />
    </Suspense>
  );
}

function pozdrav(hodina: number) {
  if (hodina < 10) return "Dobré ráno";
  if (hodina >= 18) return "Dobrý večer";
  return "Dobrý deň";
}

async function UvodObsah() {
  const p = await nacitajPrehlad();
  const dnes = teraz();
  const nastenka = process.env.TRELLO_NASTENKA_URL;
  const datum = datumDlho(dnes.toISOString().slice(0, 19).replace("T", " "));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-lg text-tlmena first-letter:uppercase">{datum}</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight sm:text-[2.6rem]">
            {pozdrav(dnes.getUTCHours())}
          </h1>
        </div>
        {nastenka && (
          <a
            href={nastenka}
            target="_blank"
            rel="noopener noreferrer"
            className="plynulo inline-flex items-center gap-2 rounded-xl border border-linka-silna bg-karta px-4 py-3 font-medium hover:bg-papier"
          >
            <IkonaNastenka width={20} height={20} className="text-uloha" />
            Nástenka úloh v Trelle
            <IkonaOdkaz width={16} height={16} className="text-tlmena" />
          </a>
        )}
      </div>

      <section aria-labelledby="suhrn-nadpis" className="mt-8">
        <h2 id="suhrn-nadpis" className="text-lg font-medium text-tlmena">
          Za posledných 30 dní
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Dlazdica
            ikona={IkonaTelefon}
            farba="hovor"
            hodnota={p.suhrn.hovory}
            popis="Hovorov s klientmi"
            doplnok={p.suhrn.hovory ? `spolu ${p.suhrn.casNaHovoroch}` : undefined}
          />
          <Dlazdica ikona={IkonaEmail} farba="email" hodnota={p.suhrn.emaily} popis="E-mailov od klientov" />
          <Dlazdica ikona={IkonaUloha} farba="uloha" hodnota={p.suhrn.ulohy} popis="Úloh v Trelle" doplnok="z hovorov a e-mailov" />
          <Dlazdica ikona={IkonaSpravy} farba="spravy" hodnota={p.suhrn.spravy} popis="Správ v chate" />
        </div>
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <ZoznamKlientov klienti={p.klienti} />

        <aside aria-labelledby="aktivita-nadpis">
          <h2 id="aktivita-nadpis" className="font-serif text-2xl font-semibold">
            Posledná aktivita
          </h2>
          {p.posledne.length === 0 ? (
            <p className="mt-5 text-tlmena">Zatiaľ žiadna komunikácia.</p>
          ) : (
            <ol className="mt-5 overflow-hidden rounded-2xl border border-linka bg-karta">
              {p.posledne.map((a, i) => {
                const Ikona = ikonaPodlaTypu[a.typ as keyof typeof ikonaPodlaTypu] ?? IkonaUloha;
                return (
                  <li key={i} className="border-b border-linka last:border-b-0">
                    <Link
                      href={`/klient/${encodeURIComponent(a.klientId)}`}
                      className="plynulo flex gap-3.5 px-4 py-3.5 hover:bg-papier"
                    >
                      <span
                        className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg ${farbaIkony(
                          (a.typ in ikonaPodlaTypu ? a.typ : "uloha") as "hovor" | "email" | "uloha" | "spravy",
                        )}`}
                      >
                        <Ikona width={18} height={18} />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold">{a.klient}</span>
                        <span className="line-clamp-2 block text-[0.95rem] leading-snug">{a.text}</span>
                        <span className="block text-sm text-tlmena">{a.kedy}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </aside>
      </div>
    </>
  );
}

function Nacitavam() {
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="sr-only">Načítavam prehľad klientov…</p>
      <div className="h-6 w-56 animate-pulse rounded-lg bg-linka" />
      <div className="mt-3 h-11 w-72 animate-pulse rounded-lg bg-linka" />
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-linka/60" />
        ))}
      </div>
      <div className="mt-12 space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-linka/60" />
        ))}
      </div>
    </div>
  );
}
