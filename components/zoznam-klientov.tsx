"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { KlientRiadok } from "@/lib/klient";
import { inicialy } from "@/lib/meno";
import { IkonaEmail, IkonaHladat, IkonaSpravy, IkonaTelefon, IkonaUloha, IkonaVpravo } from "./ikony";

const bezDiakritiky = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const TYP_TEXT: Record<string, string> = {
  hovor: "hovor",
  email: "e-mail",
  uloha: "úloha",
  spravy: "správy",
};

export function ZoznamKlientov({ klienti }: { klienti: KlientRiadok[] }) {
  const [hladat, setHladat] = useState("");
  const [poradie, setPoradie] = useState<"kontakt" | "meno">("kontakt");

  const zobrazeni = useMemo(() => {
    const q = bezDiakritiky(hladat.trim());
    const filtr = q
      ? klienti.filter((k) => bezDiakritiky([k.meno, k.email, ...k.poradcovia].join(" ")).includes(q))
      : klienti;
    return [...filtr].sort((a, b) =>
      poradie === "meno" ? a.meno.localeCompare(b.meno, "sk") : b.poslednyDatum.localeCompare(a.poslednyDatum),
    );
  }, [klienti, hladat, poradie]);

  return (
    <section aria-labelledby="klienti-nadpis">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="klienti-nadpis" className="font-serif text-2xl font-semibold">
          Klienti <span className="text-tlmena">({klienti.length})</span>
        </h2>
        <div role="group" aria-label="Zoradenie" className="inline-flex rounded-xl border border-linka-silna bg-karta p-1">
          {(
            [
              ["kontakt", "Podľa posledného kontaktu"],
              ["meno", "Podľa mena"],
            ] as const
          ).map(([hodnota, text]) => (
            <button
              key={hodnota}
              type="button"
              aria-pressed={poradie === hodnota}
              onClick={() => setPoradie(hodnota)}
              className={`plynulo rounded-lg px-3.5 py-2 text-[0.95rem] font-medium ${
                poradie === hodnota ? "bg-znacka text-white" : "text-tlmena hover:text-atrament"
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      <label className="relative mt-5 block">
        <span className="sr-only">Hľadať klienta</span>
        <IkonaHladat className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-tlmena" />
        <input
          type="search"
          value={hladat}
          onChange={(e) => setHladat(e.target.value)}
          placeholder="Hľadať podľa mena, e-mailu alebo poradcu"
          className="plynulo block w-full rounded-2xl border-2 border-linka-silna bg-karta py-3.5 pr-4 pl-13 text-lg outline-none placeholder:text-tlmena/80 focus:border-znacka"
        />
      </label>

      {zobrazeni.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-linka-silna px-6 py-10 text-center text-lg text-tlmena">
          {hladat ? `Nenašiel sa žiadny klient pre „${hladat}“.` : "Zatiaľ tu nie sú žiadni klienti."}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {zobrazeni.map((k) => (
            <li key={k.id}>
              <Link
                href={`/klient/${encodeURIComponent(k.id)}`}
                className="plynulo group flex items-center gap-4 rounded-2xl border border-linka bg-karta p-4 hover:border-linka-silna hover:shadow-[0_8px_24px_-12px_rgba(27,36,48,0.18)] sm:gap-5 sm:p-5"
              >
                <span
                  aria-hidden
                  className="grid size-13 shrink-0 place-items-center rounded-full bg-znacka-jemna font-serif text-lg font-semibold text-znacka"
                >
                  {inicialy(k.meno)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-xl font-semibold">{k.meno}</span>
                    {k.znacka && (
                      <span className="rounded-md bg-papier px-2 py-0.5 text-xs font-semibold tracking-wide text-tlmena">
                        {k.znacka}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-tlmena">
                    Posledný kontakt: <span className="text-atrament">{k.poslednyKontakt}</span>
                    {k.poslednyTyp && <> ({TYP_TEXT[k.poslednyTyp] ?? k.poslednyTyp})</>}
                    {k.poradcovia.length > 0 && <span className="hidden sm:inline"> · {k.poradcovia.join(", ")}</span>}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem] text-tlmena">
                    <Pocet ikona={<IkonaTelefon width={18} height={18} className="text-hovor" />} text={`${k.hovory} ${k.hovory === 1 ? "hovor" : k.hovory >= 2 && k.hovory <= 4 ? "hovory" : "hovorov"}${k.hovory ? ` · ${k.casNaHovoroch}` : ""}`} />
                    <Pocet ikona={<IkonaEmail width={18} height={18} className="text-email" />} text={`${k.emaily} ${k.emaily === 1 ? "e-mail" : k.emaily >= 2 && k.emaily <= 4 ? "e-maily" : "e-mailov"}`} />
                    <Pocet ikona={<IkonaUloha width={18} height={18} className="text-uloha" />} text={`${k.ulohy} ${k.ulohy === 1 ? "úloha" : k.ulohy >= 2 && k.ulohy <= 4 ? "úlohy" : "úloh"}`} />
                    <Pocet ikona={<IkonaSpravy width={18} height={18} className="text-spravy" />} text={`${k.spravy} ${k.spravy === 1 ? "správa" : k.spravy >= 2 && k.spravy <= 4 ? "správy" : "správ"}`} />
                  </span>
                </span>
                <IkonaVpravo className="shrink-0 text-tlmena transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Pocet({ ikona, text }: { ikona: React.ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {ikona}
      {text}
    </span>
  );
}
