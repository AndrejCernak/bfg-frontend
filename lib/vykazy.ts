import "server-only";

import { io } from "next/cache";
import { cache } from "react";

import { hrefEmail, hrefHovor, hrefKlient } from "./cesty";
import { datumKratko, mesiac as nazovMesiaca, nadpisDna, teraz } from "./datum";
import { frappeGet } from "./frappe";
import { castiUlohy } from "./klient";
import { minutyHovoru, trvanie } from "./trvanie";

// Výkazy času (server skript prehlad_vykazy): zapísaná práca poradcov na úlohách,
// e-mailoch a hovoroch klientov + hovory s klientmi, ktorých čas sa ráta sám.

export type PoradcaVolba = { id: string; meno: string };

/** Prihlásený používateľ. Vedenie dostane aj zoznam poradcov, za ktorých môže zapisovať čas. */
export type Ja = { meno: string; poradca: string | null; vedenie: boolean; poradcovia?: PoradcaVolba[] };

/**
 * Kto smie zapisovať čas a za koho. Poradca vždy za seba (`poradcovia` je null),
 * vedenie za ktoréhokoľvek poradcu (`ja` je jeho vlastný poradca, ak ním je).
 */
export type ZapisInfo = { dnes: string; ja: string | null; poradcovia: PoradcaVolba[] | null };

/** Kto je prihlásený. Raz za požiadavku, aj keď sa pýta viac komponentov. */
export const nacitajJa = cache(() => frappeGet<Ja>("prehlad_vykazy", { akcia: "ja" }));

/** Či a za koho smie prihlásený zapisovať čas (poradca za seba, vedenie za poradcov). Inak null. */
export async function zapisCasu(): Promise<ZapisInfo | null> {
  const ja = await nacitajJa();
  if (!ja.poradca && !ja.vedenie) return null;
  return { dnes: await dnesIso(), ja: ja.poradca, poradcovia: ja.vedenie ? (ja.poradcovia ?? []) : null };
}

/** Dnešný dátum „RRRR-MM-DD“ v slovenskom čase (predvolený dátum vo formulároch). */
export async function dnesIso(): Promise<string> {
  await io();
  return teraz().toISOString().slice(0, 10);
}

type RawCiel = { typ: "uloha" | "email" | "hovor"; id: string; nazov: string; obsah?: string; datum?: string | null };

type RawZapis = {
  id: string;
  poradca: string;
  poradca_meno: string;
  datum: string;
  minuty: number;
  klient: string;
  ciel: RawCiel | null;
  popis: string;
  zapisane: string | null;
  /** Kto zápis urobil, ak nie samotný poradca (napr. vedenie za neho). */
  zapisal?: string;
  moze_zmazat: boolean;
};

type RawHovor = {
  id: string;
  poradca: string;
  poradca_meno: string;
  datum: string | null;
  sekundy: number;
  klient: string;
  tema: string;
};

type RawZoznam = {
  od: string;
  do: string;
  poradca: string;
  klient: string;
  poradcovia: { id: string; meno: string }[];
  zapisy: RawZapis[];
  hovory: RawHovor[];
};

export type TypCiela = "uloha" | "email" | "hovor";

export type RiadokVykazu = {
  kluc: string;
  id: string;
  datum: string;
  automaticky: boolean;
  minuty: number;
  trvanie: string;
  klient: string;
  klientHref: string;
  typ: TypCiela | null;
  nazov: string;
  href: string | null;
  externy: boolean;
  popis: string;
  poradca: string;
  zapisal: string;
  mozeZmazat: boolean;
  poradie: string;
};

export type DenVykazu = { datum: string; nadpis: string; trvanie: string; riadky: RiadokVykazu[] };

export type SuhrnRiadok = { kluc: string; nazov: string; href?: string; zapisane: string; hovory: string; spolu: string };

export type Vykazy = {
  ja: Ja;
  mesiac: { kluc: string; nazov: string; predosly: string; dalsi: string | null };
  poradca: string;
  klient: string;
  poradcovia: { id: string; meno: string }[];
  suhrn: { spolu: string; zapisane: string; hovory: string; klientov: number; zapisov: number; hovorov: number };
  dni: DenVykazu[];
  riadky: RiadokVykazu[];
  poKlientoch: SuhrnRiadok[];
  poPoradcoch: SuhrnRiadok[];
};

const kluMesiaca = (r: number, m: number) => `${r}-${String(m).padStart(2, "0")}`;

/** Názov toho, na čom sa pracovalo, a odkaz naň. */
function ciel(z: RawZapis): Pick<RiadokVykazu, "typ" | "nazov" | "href" | "externy"> {
  const c = z.ciel;
  if (!c) return { typ: null, nazov: z.popis || "Práca pre klienta", href: null, externy: false };
  if (c.typ === "uloha") {
    const trello = castiUlohy(`Úloha: ${c.nazov}`, c.obsah ?? "").trello;
    return { typ: "uloha", nazov: c.nazov, href: trello, externy: Boolean(trello) };
  }
  if (c.typ === "email") return { typ: "email", nazov: c.nazov || "(bez predmetu)", href: hrefEmail(z.klient, c.id), externy: false };
  return { typ: "hovor", nazov: c.nazov || `Hovor ${datumKratko(c.datum)}`, href: hrefHovor(z.klient, c.id), externy: false };
}

export async function nacitajVykazy(f: { mesiac?: string; poradca?: string; klient?: string }): Promise<Vykazy> {
  const ja = await nacitajJa();
  await io();
  const dnes = teraz();
  const tento = kluMesiaca(dnes.getUTCFullYear(), dnes.getUTCMonth() + 1);
  const kluc = f.mesiac && /^\d{4}-(0[1-9]|1[0-2])$/.test(f.mesiac) && f.mesiac <= tento ? f.mesiac : tento;
  const [r, m] = kluc.split("-").map(Number);
  const poslednyDen = new Date(Date.UTC(r, m, 0)).getUTCDate();

  const raw = await frappeGet<RawZoznam>("prehlad_vykazy", {
    akcia: "zoznam",
    od: `${kluc}-01`,
    do: `${kluc}-${String(poslednyDen).padStart(2, "0")}`,
    poradca: ja.vedenie ? (f.poradca ?? "") : "",
    klient: f.klient ?? "",
  });

  const riadky: RiadokVykazu[] = [
    ...raw.zapisy.map((z) => ({
      kluc: `z-${z.id}`,
      id: z.id,
      datum: z.datum,
      automaticky: false,
      minuty: z.minuty,
      trvanie: trvanie(z.minuty),
      klient: z.klient,
      klientHref: hrefKlient(z.klient),
      ...ciel(z),
      popis: z.ciel ? z.popis : "",
      poradca: z.poradca_meno,
      zapisal: z.zapisal ?? "",
      mozeZmazat: z.moze_zmazat,
      poradie: `${z.datum} ${z.zapisane ?? ""}`,
    })),
    ...raw.hovory
      .filter((h) => h.datum)
      .map((h) => {
        const min = minutyHovoru(h.sekundy);
        return {
          kluc: `h-${h.id}-${h.poradca}`,
          id: h.id,
          datum: h.datum!.slice(0, 10),
          automaticky: true,
          minuty: min,
          trvanie: trvanie(min),
          klient: h.klient,
          klientHref: hrefKlient(h.klient),
          typ: "hovor" as const,
          nazov: h.tema || "Hovor bez zhrnutia",
          href: hrefHovor(h.klient, h.id),
          externy: false,
          popis: "",
          poradca: h.poradca_meno,
          zapisal: "",
          mozeZmazat: false,
          poradie: h.datum!,
        };
      }),
  ].sort((a, b) => b.poradie.localeCompare(a.poradie));

  const dniMapa = new Map<string, DenVykazu & { min: number }>();
  for (const riadok of riadky) {
    const d = dniMapa.get(riadok.datum) ?? { datum: riadok.datum, nadpis: nadpisDna(riadok.datum, dnes), trvanie: "", riadky: [], min: 0 };
    d.riadky.push(riadok);
    d.min += riadok.minuty;
    dniMapa.set(riadok.datum, d);
  }
  const dni = [...dniMapa.values()].map(({ min, ...d }) => ({ ...d, trvanie: trvanie(min) }));

  const suhrnPodla = (kluce: (r: RiadokVykazu) => [string, string, string | undefined]) => {
    const mapa = new Map<string, { nazov: string; href?: string; zapisane: number; hovory: number }>();
    for (const riadok of riadky) {
      const [k, nazov, href] = kluce(riadok);
      const s = mapa.get(k) ?? { nazov, href, zapisane: 0, hovory: 0 };
      if (riadok.automaticky) s.hovory += riadok.minuty;
      else s.zapisane += riadok.minuty;
      mapa.set(k, s);
    }
    return [...mapa.entries()]
      .map(([k, s]) => ({ kluc: k, ...s, sucet: s.zapisane + s.hovory }))
      .sort((a, b) => b.sucet - a.sucet)
      .map((s) => ({
        kluc: s.kluc,
        nazov: s.nazov,
        href: s.href,
        zapisane: s.zapisane ? trvanie(s.zapisane) : "–",
        hovory: s.hovory ? trvanie(s.hovory) : "–",
        spolu: trvanie(s.sucet),
      }));
  };

  const zapisaneMin = riadky.filter((x) => !x.automaticky).reduce((s, x) => s + x.minuty, 0);
  const hovoryMin = riadky.filter((x) => x.automaticky).reduce((s, x) => s + x.minuty, 0);
  const predosly = m === 1 ? kluMesiaca(r - 1, 12) : kluMesiaca(r, m - 1);
  const dalsi = m === 12 ? kluMesiaca(r + 1, 1) : kluMesiaca(r, m + 1);

  return {
    ja,
    mesiac: { kluc, nazov: nazovMesiaca(`${kluc}-01`), predosly, dalsi: dalsi <= tento ? dalsi : null },
    poradca: raw.poradca,
    klient: raw.klient,
    poradcovia: raw.poradcovia,
    suhrn: {
      spolu: trvanie(zapisaneMin + hovoryMin),
      zapisane: trvanie(zapisaneMin),
      hovory: trvanie(hovoryMin),
      klientov: new Set(riadky.map((x) => x.klient)).size,
      zapisov: raw.zapisy.length,
      hovorov: riadky.filter((x) => x.automaticky).length,
    },
    dni,
    riadky,
    poKlientoch: suhrnPodla((x) => [x.klient, x.klient, x.klientHref]),
    poPoradcoch: suhrnPodla((x) => [x.poradca, x.poradca, undefined]),
  };
}

// ---------- Možnosti pre formulár (klienti a ich úlohy, e-maily, hovory) ----------

type RawMoznost = { id: string; nazov: string; datum: string | null };
type RawMoznosti = {
  klienti: { id: string; poradcovia?: string[]; ulohy: RawMoznost[]; emaily: RawMoznost[]; hovory: RawMoznost[] }[];
};

export type MoznostKlienta = {
  id: string;
  /** Poradcovia priradení ku klientovi (ich klienti sú vo formulári navrchu). */
  poradcovia: string[];
  skupiny: { nazov: string; moznosti: { hodnota: string; nazov: string }[] }[];
};

const skrat = (s: string, n = 80) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export async function nacitajMoznosti(): Promise<MoznostKlienta[]> {
  const raw = await frappeGet<RawMoznosti>("prehlad_vykazy", { akcia: "moznosti" });
  return raw.klienti.map((k) => ({
    id: k.id,
    poradcovia: k.poradcovia ?? [],
    skupiny: [
      { nazov: "Úlohy", moznosti: k.ulohy.map((u) => ({ hodnota: `uloha:${u.id}`, nazov: skrat(u.nazov) })) },
      {
        nazov: "E-maily",
        moznosti: k.emaily.map((e) => ({ hodnota: `email:${e.id}`, nazov: `${skrat(e.nazov || "(bez predmetu)", 64)} · ${datumKratko(e.datum)}` })),
      },
      {
        nazov: "Hovory",
        moznosti: k.hovory.map((h) => ({ hodnota: `hovor:${h.id}`, nazov: `${skrat(h.nazov || "Hovor", 64)} · ${datumKratko(h.datum)}` })),
      },
    ].filter((s) => s.moznosti.length > 0),
  }));
}
