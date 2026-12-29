"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useId, useState, useTransition } from "react";

import { type UdajeUlohy, nacitajUlohu, upravitUlohu, vytvoritUlohu, zmenitStavUlohy } from "@/app/actions";
import type { StavUlohy, Uloha } from "@/lib/ulohy";
import { IkonaHodiny, IkonaVpravo } from "./ikony";
import { poradcoviaSoMnou } from "./filtre";
import { Okno, oknoFormular, oknoPata, oknoTelo, oknoZavriet } from "./okno";
import { useJa, useOkna } from "./okna";
import { PO_ZMENE, moznostiStavu } from "./stav-ulohy";
import { Typ, odkaz, pole, popisPola, tlacidlo } from "./ui";
import { Vyber } from "./vyber";

/** Čím sa predvyplní nová úloha (klient, zdrojový e-mail alebo hovor, riešiteľ). */
export type NovaUloha = {
  klientId?: string;
  riesitelId?: string;
  email?: string;
  hovor?: string;
  /** Názov e-mailu alebo hovoru, z ktorého úloha vzniká. */
  zdroj?: string;
};

type Polia = Required<UdajeUlohy>;

function Pole({ nazov, id, children }: { nazov: ReactNode; id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={popisPola}>
        {nazov}
      </label>
      {children}
    </div>
  );
}

/** Komu, pre koho a dokedy. Rovnaké pri novej aj existujúcej úlohe. */
function Zaradenie({ p, zmen, pevnyKlient }: { p: Polia; zmen: (z: Partial<Polia>) => void; pevnyKlient?: string }) {
  const ja = useJa();
  const id = useId();
  return (
    <>
      <Pole nazov="Rieši" id={`${id}-r`}>
        <Vyber id={`${id}-r`} volby={poradcoviaSoMnou(ja)} hodnota={p.riesitel} zmen={(riesitel) => zmen({ riesitel })} prazdna="Na rozdelenie" />
      </Pole>
      <Pole nazov="Klient" id={`${id}-k`}>
        {pevnyKlient ? (
          <p id={`${id}-k`} className="rounded-xl bg-mata px-3.5 py-2.5">
            {pevnyKlient}
          </p>
        ) : (
          <Vyber id={`${id}-k`} volby={ja.klienti} hodnota={p.klient} zmen={(klient) => zmen({ klient })} prazdna="Bez klienta" />
        )}
      </Pole>
      <Pole nazov="Termín" id={`${id}-t`}>
        <div className="relative">
          <input id={`${id}-t`} type="date" value={p.termin} onChange={(e) => zmen({ termin: e.target.value })} className={`peer ${pole}`} />
          {/* Safari do prázdneho poľa kreslí dnešný dátum a vyzeralo by to ako vyplnený termín. */}
          {!p.termin && (
            <span aria-hidden className="pointer-events-none absolute inset-y-px right-11 left-px flex items-center rounded-l-xl bg-white pl-3.5 text-tlmena peer-focus:hidden">
              Bez termínu
            </span>
          )}
        </div>
      </Pole>
    </>
  );
}

// ---------- Nová úloha ----------

export function OknoNovejUlohy({ navrh, zavri }: { navrh: NovaUloha; zavri: () => void }) {
  const ja = useJa();
  const { oznam } = useOkna();
  const id = useId();
  const [caka, spusti] = useTransition();
  const [chyba, setChyba] = useState("");
  const [p, setP] = useState<Polia>({
    nazov: "",
    popis: "",
    klient: navrh.klientId ?? "",
    riesitel: navrh.riesitelId ?? ja.poradca ?? "",
    termin: "",
  });
  const zmen = (z: Partial<Polia>) => setP((x) => ({ ...x, ...z }));
  const zoZdroja = Boolean(navrh.email || navrh.hovor);
  const klient = ja.klienti.find((k) => k.id === navrh.klientId)?.meno;

  const uloz = () => {
    if (!p.nazov.trim()) return setChyba("Napíšte, čo treba urobiť.");
    setChyba("");
    spusti(async () => {
      const v = await vytvoritUlohu({ ...p, email: navrh.email, hovor: navrh.hovor });
      if (!v.ok) return setChyba(v.chyba);
      const riesi = ja.poradcovia.find((x) => x.id === p.riesitel)?.meno;
      oznam(riesi ? `Úloha je vytvorená, rieši ${riesi}` : "Úloha je vytvorená");
      zavri();
    });
  };

  return (
    <Okno nadtitulok={navrh.zdroj ?? klient} nadpis="Nová úloha" zavri={zavri}>
      <form
        className={oknoFormular}
        onSubmit={(e) => {
          e.preventDefault();
          uloz();
        }}
      >
        <div className={`${oknoTelo} space-y-4`}>
          <Pole nazov="Čo treba urobiť" id={`${id}-n`}>
            <input id={`${id}-n`} value={p.nazov} onChange={(e) => zmen({ nazov: e.target.value })} maxLength={140} data-zameraj autoComplete="off" className={pole} placeholder="Napríklad: Pripraviť podklady k DPH" />
          </Pole>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*:nth-child(3)]:sm:col-span-2">
            <Zaradenie p={p} zmen={zmen} pevnyKlient={zoZdroja && klient ? klient : undefined} />
          </div>
          <Pole
            nazov={
              <>
                Podrobnosti <span className="font-normal text-tlmena">(nepovinné)</span>
              </>
            }
            id={`${id}-p`}
          >
            <textarea id={`${id}-p`} value={p.popis} onChange={(e) => zmen({ popis: e.target.value })} rows={4} className={pole} />
          </Pole>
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
          <button type="submit" disabled={caka} className={tlacidlo.hlavne}>
            {caka ? "Ukladám…" : "Vytvoriť úlohu"}
          </button>
        </div>
      </form>
    </Okno>
  );
}

// ---------- Existujúca úloha ----------

const naPolia = (u: Uloha): Polia => ({ nazov: u.nazov, popis: u.popis, klient: u.klientId, riesitel: u.riesitelId, termin: u.termin });

export function OknoUlohy({ id, dokoncit, zavri }: { id: string; dokoncit: boolean; zavri: () => void }) {
  const [vysledok, setVysledok] = useState<Awaited<ReturnType<typeof nacitajUlohu>> | null>(null);
  useEffect(() => {
    let plati = true;
    nacitajUlohu(id).then((v) => plati && setVysledok(v));
    return () => {
      plati = false;
    };
  }, [id]);

  if (!vysledok) {
    return (
      <Okno nadtitulok="Úloha" nadpis="Načítavam…" siroke zavri={zavri}>
        <div aria-hidden className="h-72 animate-pulse space-y-4 p-6">
          <div className="h-11 rounded-xl bg-mata" />
          <div className="h-32 rounded-xl bg-mata" />
        </div>
      </Okno>
    );
  }
  if (!vysledok.ok) {
    return (
      <Okno nadtitulok="Úloha" nadpis="Úlohu sa nepodarilo otvoriť" siroke zavri={zavri}>
        <p className="px-6 py-8 text-tlmena">{vysledok.chyba}</p>
      </Okno>
    );
  }
  return <DetailUlohy u={vysledok.data} dokoncit={dokoncit} zavri={zavri} />;
}

function DetailUlohy({ u, dokoncit, zavri }: { u: Uloha; dokoncit: boolean; zavri: () => void }) {
  const { zapisCasu, oznam } = useOkna();
  const id = useId();
  const [caka, spusti] = useTransition();
  const [chyba, setChyba] = useState("");
  const [p, setP] = useState<Polia>(naPolia(u));
  const povodne = naPolia(u);
  const zmeny = Object.fromEntries((Object.keys(p) as (keyof Polia)[]).filter((k) => p[k] !== povodne[k]).map((k) => [k, p[k]])) as UdajeUlohy;
  const zmenene = Object.keys(zmeny).length > 0;
  const aktivna = u.stav === "Aktívna";
  const [bezCasu, setBezCasu] = useState(dokoncit && aktivna && u.minuty === 0);
  const zmen = (z: Partial<Polia>) => setP((x) => ({ ...x, ...z }));
  const cas = { typ: "uloha", id: u.id, nazov: p.nazov, klientId: u.klientId, klient: u.klient || undefined, poradcaId: p.riesitel } as const;

  /** Najprv uloží rozrobené zmeny, potom urobí akciu. */
  const urob = (akcia: () => Promise<string | null> | string | null, sprava?: string, potom?: () => void) =>
    spusti(async () => {
      setChyba("");
      if (zmenene) {
        const v = await upravitUlohu(u.id, zmeny);
        if (!v.ok) return setChyba(v.chyba);
      }
      const c = await akcia();
      if (c) return setChyba(c);
      if (sprava) oznam(sprava);
      if (potom) potom();
      else zavri();
    });

  const nastav = (stav: StavUlohy) =>
    urob(async () => {
      const v = await zmenitStavUlohy(u.id, stav);
      return v.ok ? null : v.chyba;
    }, PO_ZMENE[stav]);
  const vyberStav = (stav: StavUlohy) => {
    if (stav === "Dokončená" && u.stav !== stav && u.minuty === 0) return setBezCasu(true);
    setBezCasu(false);
    if (stav !== u.stav) nastav(stav);
  };
  const stavy = moznostiStavu(u);
  const oznaceny = bezCasu ? "Dokončená" : u.stav;
  const dovod = aktivna ? stavy.find((s) => s.dovod)?.dovod : undefined;

  return (
    <Okno
      siroke
      zavri={zavri}
      nadtitulok={u.klient || "Bez klienta"}
      nadpis={u.nazov}
    >
      <div className={oknoTelo}>
        <div className="mb-6">
          <div role="group" aria-label="Stav úlohy" className="flex w-full rounded-full bg-mata p-1 sm:w-fit">
            {stavy.map(({ stav, dovod: preco }) => (
              <button
                key={stav}
                type="button"
                aria-pressed={stav === oznaceny}
                disabled={caka || Boolean(preco)}
                title={preco}
                onClick={() => vyberStav(stav)}
                className={`flex-1 rounded-full px-2 py-1.5 text-[0.94rem] whitespace-nowrap transition-colors pointer-coarse:py-2 disabled:cursor-not-allowed sm:px-5 ${
                  stav === oznaceny ? "bg-antracit font-bold text-white" : "text-atrament enabled:hover:bg-tyrkys disabled:text-tlmena/60"
                }`}
              >
                {stav}
              </button>
            ))}
          </div>
          {dovod && !bezCasu && <p className="mt-2 text-sm text-tlmena">Úloha má zapísaný čas, preto sa už nedá zrušiť.</p>}
          {bezCasu && (
            <div className="mt-3 rounded-karta border border-linka-silna p-4">
              <p className="font-bold">Na úlohe nie je zapísaný žiadny čas</p>
              <p className="mt-0.5 text-[0.94rem] text-tlmena">Dokončená úloha sa ráta do výkazov len so zapísaným časom.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={caka} onClick={() => urob(() => null, undefined, () => zapisCasu({ ...cas, hotova: true }))} className={tlacidlo.hlavne}>
                  <IkonaHodiny width={18} height={18} />
                  Zapísať čas a dokončiť
                </button>
                <button type="button" disabled={caka} onClick={() => nastav("Dokončená")} className={tlacidlo.vedlajsie}>
                  Dokončiť bez času
                </button>
                <button type="button" disabled={caka} onClick={() => setBezCasu(false)} className={tlacidlo.tiche}>
                  Späť
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="space-y-5">
            {aktivna ? (
              <>
                <Pole nazov="Čo treba urobiť" id={`${id}-n`}>
                  <input id={`${id}-n`} value={p.nazov} onChange={(e) => zmen({ nazov: e.target.value })} maxLength={140} autoComplete="off" className={pole} />
                </Pole>
                <Pole nazov="Podrobnosti" id={`${id}-p`}>
                  <textarea id={`${id}-p`} value={p.popis} onChange={(e) => zmen({ popis: e.target.value })} rows={p.popis ? 6 : 3} className={`${pole} field-sizing-content min-h-24`} placeholder="Čo treba vedieť k úlohe" />
                </Pole>
              </>
            ) : (
              <p className="whitespace-pre-line">{u.popis || <span className="text-tlmena">Bez podrobností.</span>}</p>
            )}

            {u.zdroj && (
              <Link href={u.zdroj.href} onClick={zavri} className="flex items-center justify-between gap-3 rounded-xl border border-linka-silna px-4 py-3 transition-colors hover:border-petrol hover:bg-mata">
                <span className="min-w-0">
                  <Typ typ={u.zdroj.typ} />
                  <span className="block truncate font-bold">{u.zdroj.popis}</span>
                </span>
                <IkonaVpravo width={18} height={18} className="shrink-0 text-petrol" />
              </Link>
            )}

            <section>
              <h3 className="mb-1.5 flex items-baseline justify-between text-sm font-bold">
                Zapísaný čas <span className="text-base">{u.cas || "–"}</span>
              </h3>
              {u.zapisy.length === 0 ? (
                <p className="border-t border-linka pt-2.5 text-[0.94rem] text-tlmena">Zatiaľ nikto nič nezapísal.</p>
              ) : (
                <ul className="border-t border-linka text-[0.94rem]">
                  {u.zapisy.map((z) => (
                    <li key={z.id} className="flex justify-between gap-4 border-b border-linka py-2">
                      <span className="min-w-0">
                        {z.poradca} <span className="text-tlmena">· {z.datum}</span>
                        {z.popis && <span className="block text-tlmena">{z.popis}</span>}
                      </span>
                      <span className="font-bold whitespace-nowrap">{z.trvanie}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="space-y-4">
            {aktivna ? (
              <Zaradenie p={p} zmen={zmen} pevnyKlient={u.zdroj?.typ === "email" && u.klientId ? u.klient : undefined} />
            ) : (
              <dl className="space-y-2 text-[0.94rem]">
                <div>
                  <dt className="text-tlmena">{u.stav === "Dokončená" ? "Dokončená" : "Zrušená"}</dt>
                  <dd>{u.uzavreta}</dd>
                </div>
                <div>
                  <dt className="text-tlmena">Rieši</dt>
                  <dd>{u.riesitel || "Nepridelená"}</dd>
                </div>
                {u.terminText && (
                  <div>
                    <dt className="text-tlmena">Termín</dt>
                    <dd>{u.terminText}</dd>
                  </div>
                )}
              </dl>
            )}
            <p className="text-sm text-tlmena">
              Vytvorené {u.vytvorena}
              {u.vytvoril && <span className="block">{u.vytvoril}</span>}
            </p>
            {u.klientHref && (
              <Link href={u.klientHref} onClick={zavri} className={`inline-flex items-center gap-1 text-[0.94rem] ${odkaz}`}>
                Otvoriť klienta
                <IkonaVpravo width={16} height={16} className="text-petrol" />
              </Link>
            )}
          </div>
        </div>
        {chyba && (
          <p role="alert" className="mt-5 font-bold text-varovanie">
            {chyba}
          </p>
        )}
      </div>

      {aktivna && !bezCasu && (
        <div className={oknoPata}>
          {zmenene && (
            <button type="button" disabled={caka} onClick={() => setP(povodne)} className={tlacidlo.tiche}>
              Vrátiť zmeny
            </button>
          )}
          {zmenene ? (
            <button type="button" disabled={caka} onClick={() => urob(() => null, "Zmeny sú uložené")} className={tlacidlo.hlavne}>
              {caka ? "Ukladám…" : "Uložiť zmeny"}
            </button>
          ) : (
            <button type="button" disabled={caka} onClick={() => zapisCasu(cas)} className={tlacidlo.hlavne}>
              <IkonaHodiny width={18} height={18} />
              Zapísať čas
            </button>
          )}
        </div>
      )}
    </Okno>
  );
}
