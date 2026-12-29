"use client";

import { useEffect, useId, useState, useTransition } from "react";

import { type MoznostiKlienta, moznostiKlienta, zapisatCas } from "@/app/actions";
import { datumKratko } from "@/lib/datum";
import { naMinuty, trvanie } from "@/lib/trvanie";
import { IkonaHotovo, IkonaMinus, IkonaPlus } from "./ikony";
import { Okno, oknoFormular, oknoPata, oknoTelo, oknoZavriet } from "./okno";
import { useJa, useOkna } from "./okna";
import { Typ, pole, popisPola, tlacidlo } from "./ui";
import { Vyber } from "./vyber";

/** Na čo sa čas zapisuje. Bez cieľa si používateľ vyberie klienta a prácu v okne. */
export type CielCasu = {
  typ?: "uloha" | "email" | "hovor";
  id?: string;
  nazov?: string;
  klientId?: string;
  klient?: string;
  /** Koho vopred vybrať, keď čas zapisuje vedenie (riešiteľ úlohy). */
  poradcaId?: string;
  /** Úloha sa zápisom má rovno dokončiť. */
  hotova?: boolean;
};

/** Čas sa pridáva po šiestich minútach (desatina hodiny). Napísať sa dá aj iný. */
const KROK = 6;
const RYCHLE = [6, 12, 18, 24, 30, 60, 90, 120];
const PODLA_TYPU = { uloha: "na úlohe", email: "na e-maile", hovor: "k hovoru" } as const;

const posunDen = (den: string, o: number) => {
  const d = new Date(`${den}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + o);
  return d.toISOString().slice(0, 10);
};

export function OknoCasu({ ciel, zavri }: { ciel: CielCasu; zavri: () => void }) {
  const ja = useJa();
  const { oznam } = useOkna();
  const id = useId();
  const [caka, spusti] = useTransition();
  const [text, setText] = useState("30 min");
  const [datum, setDatum] = useState(ja.dnes);
  const [popis, setPopis] = useState("");
  const [hotova, setHotova] = useState(Boolean(ciel.hotova));
  const [chyba, setChyba] = useState("");
  const [klient, setKlient] = useState(ciel.klientId ?? "");
  const [praca, setPraca] = useState("");
  const [moznosti, setMoznosti] = useState<{ klient: string; data: MoznostiKlienta } | null>(null);
  const [poradca, setPoradca] = useState(() =>
    ja.poradca ?? (ja.poradcovia.some((p) => p.id === ciel.poradcaId) ? ciel.poradcaId! : ""),
  );

  const pevny = ciel.typ && ciel.id ? { typ: ciel.typ, id: ciel.id } : null;
  const maCiel = Boolean(pevny);

  // Keď sa vyberá klient, dotiahnu sa jeho úlohy, e-maily a hovory.
  useEffect(() => {
    if (maCiel || !klient) return;
    let plati = true;
    moznostiKlienta(klient).then((v) => plati && v.ok && setMoznosti({ klient, data: v.data }));
    return () => {
      plati = false;
    };
  }, [klient, maCiel]);

  const minuty = naMinuty(text) ?? 0;
  // Na najbližší násobok šiestich v danom smere: 30 → 36, ale aj 45 → 48.
  const posun = (smer: 1 | -1) => {
    const krokov = smer === 1 ? Math.floor(minuty / KROK) + 1 : Math.ceil(minuty / KROK) - 1;
    setText(trvanie(Math.min(720, Math.max(KROK, krokov * KROK))));
  };
  const i = praca.indexOf(":");
  const vybranaPraca = i > 0 ? { typ: praca.slice(0, i) as "uloha" | "email" | "hovor", id: praca.slice(i + 1) } : null;
  const cielZapisu = pevny ?? vybranaPraca;
  const m = moznosti?.klient === klient ? moznosti.data : null;
  const prace = m
    ? [
        ...m.ulohy.map((u) => ({ id: `uloha:${u.id}`, meno: u.nazov, skupina: "Aktívne úlohy" })),
        ...m.emaily.map((u) => ({ id: `email:${u.id}`, meno: `${u.nazov || "(bez predmetu)"} · ${datumKratko(u.datum)}`, skupina: "E-maily" })),
        ...m.hovory.map((u) => ({ id: `hovor:${u.id}`, meno: `${u.nazov || "Hovor"} · ${datumKratko(u.datum)}`, skupina: "Hovory" })),
      ]
    : [];
  const vcera = posunDen(ja.dnes, -1);

  const uloz = () => {
    if (!minuty) return setChyba("Zadajte čas, napríklad 45 min alebo 1:30.");
    if (!poradca) return setChyba("Vyberte poradcu, za ktorého čas zapisujete.");
    if (!pevny && !klient) return setChyba("Vyberte klienta.");
    setChyba("");
    spusti(async () => {
      const v = await zapisatCas({
        minuty,
        datum,
        popis,
        klient,
        ciel: cielZapisu,
        poradca: poradca === ja.poradca ? undefined : poradca,
        hotova: hotova && cielZapisu?.typ === "uloha",
      });
      if (!v.ok) return setChyba(v.chyba);
      oznam(hotova && cielZapisu?.typ === "uloha" ? `Zapísané ${trvanie(minuty)}, úloha je hotová` : `Zapísané ${trvanie(minuty)}`);
      zavri();
    });
  };

  return (
    <Okno nadtitulok={pevny ? (ciel.klient ?? "Bez klienta") : "Výkaz času"} nadpis={pevny ? ciel.nazov : "Zapísať čas"} zavri={zavri}>
      <form
        className={oknoFormular}
        onSubmit={(e) => {
          e.preventDefault();
          uloz();
        }}
      >
        <div className={`${oknoTelo} space-y-5`}>
          {pevny && (
            <p className="flex items-center gap-2 text-sm text-tlmena">
              <Typ typ={pevny.typ} bezNazvu />
              Čas sa zapíše {PODLA_TYPU[pevny.typ]}.
            </p>
          )}

          {!pevny && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-k`} className={popisPola}>
                  Klient
                </label>
                <Vyber
                  id={`${id}-k`}
                  volby={ja.klienti}
                  hodnota={klient}
                  zmen={(k) => {
                    setKlient(k);
                    setPraca("");
                  }}
                  zastupne="Vyberte klienta"
                />
              </div>
              <div>
                <label htmlFor={`${id}-p`} className={popisPola}>
                  Na čom
                </label>
                <Vyber id={`${id}-p`} volby={prace} hodnota={praca} disabled={!klient} zmen={setPraca} prazdna={klient && !m ? "Načítavam…" : "Všeobecná práca"} />
              </div>
            </div>
          )}

          <fieldset>
            <legend className={popisPola}>Koľko času</legend>
            <div className="flex items-center gap-3 rounded-karta bg-mata p-3">
              <button type="button" onClick={() => posun(-1)} aria-label="O 6 minút menej" className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-petrol transition-colors hover:bg-tyrkys hover:text-antracit">
                <IkonaMinus />
              </button>
              <input
                aria-label="Čas, napríklad 45 min alebo 1:30"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onFocus={(e) => e.target.select()}
                onBlur={() => minuty > 0 && setText(trvanie(minuty))}
                data-zameraj
                autoComplete="off"
                className="w-full min-w-0 rounded-xl bg-transparent py-1 text-center text-[1.9rem] leading-tight font-bold tracking-[-0.02em] outline-none focus:bg-white focus:ring-3 focus:ring-tyrkys/40"
              />
              <button type="button" onClick={() => posun(1)} aria-label="O 6 minút viac" className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-petrol transition-colors hover:bg-tyrkys hover:text-antracit">
                <IkonaPlus />
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {RYCHLE.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={minuty === r}
                  onClick={() => setText(trvanie(r))}
                  className={`rounded-full border px-1 py-1.5 text-[0.94rem] whitespace-nowrap transition-colors pointer-coarse:py-2.5 ${
                    minuty === r ? "border-antracit bg-antracit font-bold text-white" : "border-linka-silna hover:border-petrol hover:bg-mata"
                  }`}
                >
                  {r === 90 ? "1,5 h" : trvanie(r)}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className={popisPola}>Kedy</legend>
            <div className="flex flex-wrap gap-2">
              {[
                { d: ja.dnes, n: "Dnes" },
                { d: vcera, n: "Včera" },
              ].map((x) => (
                <button
                  key={x.n}
                  type="button"
                  aria-pressed={datum === x.d}
                  onClick={() => setDatum(x.d)}
                  className={`rounded-full border px-4 py-2 transition-colors ${
                    datum === x.d ? "border-antracit bg-antracit font-bold text-white" : "border-linka-silna hover:border-petrol hover:bg-mata"
                  }`}
                >
                  {x.n}
                </button>
              ))}
              <input
                type="date"
                aria-label="Iný deň"
                value={datum}
                max={ja.dnes}
                onChange={(e) => e.target.value && setDatum(e.target.value)}
                className={`${pole} w-auto! rounded-full! py-2! max-sm:min-w-32 max-sm:flex-1`}
              />
            </div>
          </fieldset>

          <div>
            <label htmlFor={`${id}-c`} className={popisPola}>
              Čo sa robilo <span className="font-normal text-tlmena">(nepovinné)</span>
            </label>
            <textarea id={`${id}-c`} value={popis} onChange={(e) => setPopis(e.target.value)} rows={2} maxLength={1000} className={pole} placeholder="Napríklad: príprava podkladov k DPH" />
          </div>

          {ja.vedenie && (
            <div>
              <label htmlFor={`${id}-v`} className={popisPola}>
                Za koho
              </label>
              <Vyber id={`${id}-v`} volby={ja.poradcovia} hodnota={poradca} zmen={setPoradca} zastupne="Vyberte poradcu" />
            </div>
          )}

          {cielZapisu?.typ === "uloha" && (
            <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${hotova ? "border-petrol bg-mata" : "border-linka-silna hover:bg-mata/60"}`}>
              <input type="checkbox" checked={hotova} onChange={(e) => setHotova(e.target.checked)} className="peer sr-only" />
              <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-md border peer-focus-visible:ring-3 peer-focus-visible:ring-tyrkys/50 ${hotova ? "border-tyrkys bg-tyrkys" : "border-sivy bg-white"}`}>
                {hotova && <IkonaHotovo width={17} height={17} strokeWidth={2.6} />}
              </span>
              <span>
                <span className="block font-bold">Úloha je hotová</span>
                <span className="block text-sm text-tlmena">Po uložení sa presunie medzi dokončené.</span>
              </span>
            </label>
          )}

          {chyba && (
            <p role="alert" className="font-bold text-varovanie">
              {chyba}
            </p>
          )}
        </div>
        <div className={oknoPata}>
          <button type="button" onClick={zavri} className={`${tlacidlo.tiche} ${oknoZavriet}`}>
            Zavrieť
          </button>
          <button type="submit" disabled={caka || !minuty} className={tlacidlo.hlavne}>
            {caka ? "Ukladám…" : minuty ? `Zapísať ${trvanie(minuty)}` : "Zapísať čas"}
          </button>
        </div>
      </form>
    </Okno>
  );
}
