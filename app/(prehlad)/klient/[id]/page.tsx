import Link from "next/link";
import { Suspense } from "react";

import { CasovaOs } from "@/components/casova-os";
import { Dlazdica } from "@/components/dlazdica";
import { IkonaEmail, IkonaSpat, IkonaSpravy, IkonaTelefon, IkonaUloha } from "@/components/ikony";
import { sklon } from "@/lib/datum";
import { nacitajKlienta } from "@/lib/klient";
import { inicialy } from "@/lib/meno";

export default function KlientStranka({ params }: PageProps<"/klient/[id]">) {
  return (
    <>
      <Link
        href="/"
        className="plynulo -ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-2 text-lg font-medium text-znacka hover:underline"
      >
        <IkonaSpat width={22} height={22} />
        Všetci klienti
      </Link>
      <Suspense fallback={<Nacitavam />}>
        <KlientObsah params={params} />
      </Suspense>
    </>
  );
}

function dekoduj(id: string) {
  try {
    return id.includes("%") ? decodeURIComponent(id) : id;
  } catch {
    return id;
  }
}

async function KlientObsah({ params }: { params: PageProps<"/klient/[id]">["params"] }) {
  const { id } = await params;
  const k = await nacitajKlienta(dekoduj(id));
  const s = k.suhrn;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-5">
        <span
          aria-hidden
          className="grid size-18 shrink-0 place-items-center rounded-full bg-znacka font-serif text-2xl font-semibold text-white"
        >
          {inicialy(k.meno)}
        </span>
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-x-3 font-serif text-4xl font-semibold tracking-tight sm:text-[2.6rem]">
            {k.meno}
            {k.znacka && (
              <span className="rounded-md bg-karta px-2 py-0.5 font-sans text-sm font-semibold tracking-wide text-tlmena ring-1 ring-linka">
                {k.znacka}
              </span>
            )}
          </h1>
          <p className="mt-1 text-lg text-tlmena">
            {k.email && (
              <>
                <a href={`mailto:${k.email}`} className="text-znacka hover:underline">
                  {k.email}
                </a>
                {" · "}
              </>
            )}
            Posledný kontakt <span className="text-atrament">{s.poslednyKontakt}</span>
            {s.prvyKontakt && <> · Prvý kontakt {s.prvyKontakt}</>}
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Dlazdica
          ikona={IkonaTelefon}
          farba="hovor"
          hodnota={s.hovory}
          popis={sklon(s.hovory, "Hovor", "Hovory", "Hovorov")}
          doplnok={s.hovory ? `spolu ${s.casNaHovoroch}, priemer ${s.priemerHovoru}` : undefined}
        />
        <Dlazdica ikona={IkonaEmail} farba="email" hodnota={s.emaily} popis={sklon(s.emaily, "E-mail", "E-maily", "E-mailov")} />
        <Dlazdica
          ikona={IkonaUloha}
          farba="uloha"
          hodnota={s.ulohy}
          popis={sklon(s.ulohy, "Úloha v Trelle", "Úlohy v Trelle", "Úloh v Trelle")}
        />
        <Dlazdica
          ikona={IkonaSpravy}
          farba="spravy"
          hodnota={s.spravy}
          popis={sklon(s.spravy, "Správa v chate", "Správy v chate", "Správ v chate")}
          doplnok={s.spravy ? `${s.spravyOdKlienta} od klienta` : undefined}
        />
      </div>

      {k.poradcovia.length > 0 && (
        <section aria-labelledby="poradcovia-nadpis" className="mt-14">
          <h2 id="poradcovia-nadpis" className="font-serif text-2xl font-semibold">
            Kto s klientom komunikuje
          </h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {k.poradcovia.map((p) => (
              <li key={p.meno} className="rounded-2xl border border-linka bg-karta p-5">
                <p className="text-lg font-semibold">{p.meno}</p>
                <p className="text-tlmena">{p.posledny ? `Naposledy ${p.posledny}` : "Zatiaľ bez kontaktu"}</p>
                <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <IkonaTelefon width={18} height={18} className="text-hovor" />
                    {p.hovory} {sklon(p.hovory, "hovor", "hovory", "hovorov")}
                    {p.hovory > 0 && <span className="text-tlmena">({p.casNaHovoroch})</span>}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <IkonaSpravy width={18} height={18} className="text-spravy" />
                    {p.spravy} {sklon(p.spravy, "správa", "správy", "správ")}
                  </span>
                  {p.emaily > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <IkonaEmail width={18} height={18} className="text-email" />
                      {p.emaily} {sklon(p.emaily, "e-mail", "e-maily", "e-mailov")}
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CasovaOs dni={k.dni} ulohy={k.ulohy} pocty={k.pocty} />
    </>
  );
}

function Nacitavam() {
  return (
    <div aria-busy="true" className="mt-4">
      <p className="sr-only">Načítavam údaje o klientovi…</p>
      <div className="flex items-center gap-5">
        <div className="size-18 animate-pulse rounded-full bg-linka" />
        <div className="space-y-3">
          <div className="h-10 w-72 animate-pulse rounded-lg bg-linka" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded-lg bg-linka/70" />
        </div>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-linka/60" />
        ))}
      </div>
      <div className="mt-14 space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-linka/60" />
        ))}
      </div>
    </div>
  );
}
