"use client";

import { startTransition, useActionState, useId, useState, useTransition } from "react";

import { type StavZapisu, zapisatCas, zmazatCas } from "@/app/actions";
import type { MoznostKlienta } from "@/lib/vykazy";
import { naMinuty, trvanie } from "@/lib/trvanie";
import { IkonaHodiny } from "./ikony";

const pole =
  "block w-full rounded-md border border-linka-silna bg-white px-3 py-2 outline-none placeholder:text-slaba focus:border-znacka focus:ring-3 focus:ring-znacka/10 disabled:bg-papier disabled:text-slaba";
const stitok = "mb-1 block text-sm font-medium";
const hlavneTlacidlo =
  "inline-flex items-center justify-center rounded-md bg-znacka px-4 py-2 font-medium text-white transition-colors hover:bg-znacka-tmava disabled:opacity-60";
const vedlajsieTlacidlo = "rounded-md px-3 py-2 text-tlmena transition-colors hover:bg-black/[0.04] hover:text-atrament";

const RYCHLE = [15, 30, 45, 60, 90, 120];
const naText = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const ZACIATOK: StavZapisu = { ok: false, chyba: null, pocet: 0 };

/** Trvanie, dátum a popis práce. Hodnoty drží sám, takže pri chybe nič nezmizne. */
function PoliaCasu({ dnes, siroke = false, autoFocus = false }: { dnes: string; siroke?: boolean; autoFocus?: boolean }) {
  const id = useId();
  const [text, setText] = useState("");
  const [datum, setDatum] = useState(dnes);
  const [popis, setPopis] = useState("");
  const minuty = naMinuty(text);

  return (
    <div className={siroke ? "grid gap-4 md:grid-cols-[minmax(0,19rem)_10rem_minmax(0,1fr)]" : "space-y-3"}>
      <div>
        <label htmlFor={`${id}-t`} className={stitok}>
          Koľko času
        </label>
        <input
          id={`${id}-t`}
          name="trvanie"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="napr. 0:45 alebo 1,5 h"
          autoComplete="off"
          autoFocus={autoFocus}
          required
          className={pole}
        />
        <div className="mt-1.5 flex flex-wrap gap-1">
          {RYCHLE.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setText(naText(m))}
              aria-pressed={minuty === m}
              className={`rounded border px-1.5 py-0.5 text-[0.8rem] tabular-nums transition-colors ${
                minuty === m ? "border-znacka bg-znacka-jemna text-znacka" : "border-linka bg-white text-tlmena hover:border-linka-silna hover:text-atrament"
              }`}
            >
              {trvanie(m)}
            </button>
          ))}
        </div>
        {text && !minuty && <p className="mt-1 text-sm text-varovanie">Skúste napríklad 1:30, 45 min alebo 1,5 h.</p>}
      </div>
      <div>
        <label htmlFor={`${id}-d`} className={stitok}>
          Dátum
        </label>
        <input
          id={`${id}-d`}
          type="date"
          name="datum"
          value={datum}
          max={dnes}
          onChange={(e) => setDatum(e.target.value)}
          required
          className={pole}
        />
      </div>
      <div>
        <label htmlFor={`${id}-p`} className={stitok}>
          Čo ste robili <span className="font-normal text-slaba">(nepovinné)</span>
        </label>
        <input
          id={`${id}-p`}
          name="popis"
          value={popis}
          onChange={(e) => setPopis(e.target.value)}
          maxLength={1000}
          placeholder="napr. príprava zmluvy, telefonát s bankou"
          className={pole}
        />
      </div>
    </div>
  );
}

function Chyba({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="text-sm text-varovanie">
      {text}
    </p>
  ) : null;
}

/** Odošle formulár bez automatického vyčistenia (pri chybe ostanú zadané hodnoty). */
function odoslat(akcia: (d: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => akcia(data));
  };
}

/**
 * Tlačidlo „Zapísať čas“ pri úlohe, e-maile alebo hovore. Po kliknutí sa rozbalí malý formulár.
 * `ciel` je „uloha:ID“, „email:ID“ alebo „hovor:ID“.
 */
export function ZapisCasu({ klient, ciel, dnes, zapisane }: { klient: string; ciel: string; dnes: string; zapisane?: string }) {
  const [otvorene, setOtvorene] = useState(false);
  const [stav, akcia, caka] = useActionState(zapisatCas, ZACIATOK);
  const [videnyPocet, setVidenyPocet] = useState(0);
  if (stav.pocet !== videnyPocet) {
    setVidenyPocet(stav.pocet);
    setOtvorene(false);
  }

  if (!otvorene) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <button
          type="button"
          onClick={() => setOtvorene(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-linka-silna bg-white px-2.5 py-1 text-sm font-medium whitespace-nowrap text-atrament transition-colors hover:bg-papier"
        >
          <IkonaHodiny width={15} height={15} className="text-slaba" />
          Zapísať čas
        </button>
        {stav.pocet > 0 && <span className="text-sm text-uloha">Zapísané</span>}
        {zapisane && stav.pocet === 0 && <span className="text-sm text-tlmena tabular-nums">{zapisane} zapísané</span>}
      </span>
    );
  }

  return (
    <form onSubmit={odoslat(akcia)} className="mt-1 space-y-3 rounded-md border border-linka bg-papier p-3 text-left">
      <input type="hidden" name="klient" value={klient} />
      <input type="hidden" name="ciel" value={ciel} />
      <PoliaCasu dnes={dnes} autoFocus />
      <Chyba text={stav.chyba} />
      <div className="flex items-center gap-2">
        <button type="submit" disabled={caka} className={hlavneTlacidlo}>
          {caka ? "Ukladám…" : "Uložiť"}
        </button>
        <button type="button" onClick={() => setOtvorene(false)} className={vedlajsieTlacidlo}>
          Zrušiť
        </button>
      </div>
    </form>
  );
}

/** Celý formulár na stránke Výkazy: klient, na čom ste pracovali, čas. */
export function FormularVykazu({
  klienti,
  dnes,
  klient: predvolenyKlient = "",
  ciel: predvolenyCiel = "",
}: {
  klienti: MoznostKlienta[];
  dnes: string;
  klient?: string;
  ciel?: string;
}) {
  const id = useId();
  const [klient, setKlient] = useState(klienti.some((k) => k.id === predvolenyKlient) ? predvolenyKlient : "");
  const [ciel, setCiel] = useState(predvolenyCiel);
  const [stav, akcia, caka] = useActionState(zapisatCas, ZACIATOK);
  // Po uložení ostane klient, ale „na čom“ sa vyčistí, aby sa omylom nezapísalo to isté znova.
  const [videnyPocet, setVidenyPocet] = useState(0);
  if (stav.pocet !== videnyPocet) {
    setVidenyPocet(stav.pocet);
    setCiel("");
  }
  const vybrany = klienti.find((k) => k.id === klient);
  const moji = klienti.filter((k) => k.moj);
  const ostatni = klienti.filter((k) => !k.moj);

  return (
    <form onSubmit={odoslat(akcia)} className="space-y-4 rounded-lg border border-linka bg-white p-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor={`${id}-k`} className={stitok}>
            Klient
          </label>
          <select
            id={`${id}-k`}
            name="klient"
            value={klient}
            onChange={(e) => {
              setKlient(e.target.value);
              setCiel("");
            }}
            required
            className={pole}
          >
            <option value="">Vyberte klienta</option>
            {moji.length > 0 && (
              <optgroup label="Moji klienti">
                {moji.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.id}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label={moji.length > 0 ? "Ostatní klienti" : "Klienti"}>
              {ostatni.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.id}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-c`} className={stitok}>
            Na čom ste pracovali <span className="font-normal text-slaba">(nepovinné)</span>
          </label>
          <select
            id={`${id}-c`}
            name="ciel"
            value={ciel}
            onChange={(e) => setCiel(e.target.value)}
            disabled={!vybrany}
            className={pole}
          >
            <option value="">{vybrany ? "Všeobecná práca pre klienta" : "Najprv vyberte klienta"}</option>
            {vybrany?.skupiny.map((s) => (
              <optgroup key={s.nazov} label={s.nazov}>
                {s.moznosti.map((m) => (
                  <option key={m.hodnota} value={m.hodnota}>
                    {m.nazov}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>
      <PoliaCasu key={stav.pocet} dnes={dnes} siroke />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={caka} className={hlavneTlacidlo}>
          {caka ? "Ukladám…" : "Zapísať čas"}
        </button>
        {stav.ok && !caka && <span className="text-sm text-uloha">Zapísané. Nájdete to nižšie v zozname.</span>}
        <Chyba text={stav.chyba} />
      </div>
    </form>
  );
}

/** Zmazanie vlastného zápisu (s potvrdením). */
export function ZmazatZapis({ id, popis }: { id: string; popis: string }) {
  const [caka, spusti] = useTransition();
  const [chyba, setChyba] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={caka}
        onClick={() => {
          if (!window.confirm(`Zmazať zápis ${popis}?`)) return;
          spusti(async () => {
            const r = await zmazatCas(id);
            setChyba(r.chyba);
          });
        }}
        className="text-sm text-slaba transition-colors hover:text-varovanie disabled:opacity-60"
      >
        {caka ? "Mažem…" : "Zmazať"}
      </button>
      {chyba && (
        <span role="alert" className="block text-sm text-varovanie">
          {chyba}
        </span>
      )}
    </>
  );
}
