import "server-only";

import { io } from "next/cache";

import { datumKratko, naDate, teraz } from "./datum";
import { nacitaj } from "./frappe";
import type { Volba } from "./ja";
import { minutyHovoru } from "./trvanie";

// Reporty. Prvé tri rozpisy sú „Prehľad aktivít“ priamo z Frappe (server skript web_report),
// štvrtý ráta odpracovaný čas podľa klientov z výkazov (web_vykazy).

export const ROZPISY = [
  { id: "dvojice", nazov: "Po dvojiciach", popis: "Kto s kým komunikoval: hovory, čas na hovoroch a správy." },
  { id: "ludia", nazov: "Po ľuďoch", popis: "Každý človek zvlášť: hovory, čas na hovoroch a odoslané správy." },
  { id: "zaznamy", nazov: "Jednotlivé záznamy", popis: "Každý hovor a správa v samostatnom riadku." },
  { id: "klienti", nazov: "Čas podľa klientov", popis: "Odpracovaný čas na klientoch: zapísaná práca a hovory." },
] as const;

export type Rozpis = (typeof ROZPISY)[number]["id"];

const FRAPPE_ROZPIS = { dvojice: "Po dvojiciach", ludia: "Po ludoch", zaznamy: "Jednotlive zaznamy" } as const;

export type TypStlpca = "text" | "cislo" | "trvanie" | "datum";
export type Stlpec = { kluc: string; nazov: string; typ: TypStlpca; sucet?: boolean };
export type Hodnota = string | number | null;

export type Report = {
  od: string;
  do: string;
  rozpis: Rozpis;
  nazov: string;
  poradca: string;
  osoba: string;
  stlpce: Stlpec[];
  /** Trvanie je v sekundách, dátum „RRRR-MM-DD HH:MM:SS“. */
  riadky: Record<string, Hodnota>[];
  sucty: Record<string, number>;
  osoby: Volba[];
  obdobia: { nazov: string; od: string; do: string }[];
};

const STLPCE: Record<Rozpis, Stlpec[]> = {
  dvojice: [
    { kluc: "klient", nazov: "Klient", typ: "text" },
    { kluc: "firma", nazov: "Firma", typ: "text" },
    { kluc: "poradca", nazov: "Poradca", typ: "text" },
    { kluc: "poradca2", nazov: "Poradca 2", typ: "text" },
    { kluc: "skupina", nazov: "Skupina", typ: "text" },
    { kluc: "hovory", nazov: "Hovory", typ: "cislo", sucet: true },
    { kluc: "cas", nazov: "Čas na hovoroch", typ: "trvanie", sucet: true },
    { kluc: "spravy", nazov: "Správy", typ: "cislo", sucet: true },
    { kluc: "posledny", nazov: "Posledný kontakt", typ: "datum" },
  ],
  ludia: [
    { kluc: "meno", nazov: "Meno", typ: "text" },
    { kluc: "rola", nazov: "Rola", typ: "text" },
    { kluc: "email", nazov: "E-mail", typ: "text" },
    { kluc: "hovory", nazov: "Hovory", typ: "cislo" },
    { kluc: "cas", nazov: "Čas na hovoroch", typ: "trvanie" },
    { kluc: "odoslane_spravy", nazov: "Odoslané správy", typ: "cislo", sucet: true },
  ],
  zaznamy: [
    { kluc: "kedy", nazov: "Kedy", typ: "datum" },
    { kluc: "druh", nazov: "Druh", typ: "text" },
    { kluc: "od", nazov: "Od", typ: "text" },
    { kluc: "komu", nazov: "Komu", typ: "text" },
    { kluc: "cas", nazov: "Trvanie", typ: "trvanie", sucet: true },
  ],
  klienti: [
    { kluc: "klient", nazov: "Klient", typ: "text" },
    { kluc: "poradcovia", nazov: "Poradcovia", typ: "text" },
    { kluc: "zapisy", nazov: "Zápisy práce", typ: "cislo", sucet: true },
    { kluc: "praca", nazov: "Zapísaná práca", typ: "trvanie", sucet: true },
    { kluc: "hovory", nazov: "Hovory", typ: "cislo", sucet: true },
    { kluc: "cas", nazov: "Čas na hovoroch", typ: "trvanie", sucet: true },
    { kluc: "spolu", nazov: "Spolu", typ: "trvanie", sucet: true },
  ],
};

const iso = (d: Date) => d.toISOString().slice(0, 10);
const posun = (d: Date, dni: number) => new Date(d.getTime() + dni * 86_400_000);

/** Rýchle voľby obdobia: tento a minulý týždeň, mesiac a rok. */
function obdobia(dnes: Date) {
  const pondelok = posun(dnes, -((dnes.getUTCDay() + 6) % 7));
  const [r, m] = [dnes.getUTCFullYear(), dnes.getUTCMonth()];
  const den = (rr: number, mm: number, dd: number) => iso(new Date(Date.UTC(rr, mm, dd)));
  return [
    { nazov: "Tento týždeň", od: iso(pondelok), do: iso(posun(pondelok, 6)) },
    { nazov: "Minulý týždeň", od: iso(posun(pondelok, -7)), do: iso(posun(pondelok, -1)) },
    { nazov: "Tento mesiac", od: den(r, m, 1), do: den(r, m + 1, 0) },
    { nazov: "Minulý mesiac", od: den(r, m - 1, 1), do: den(r, m, 0) },
    { nazov: "Tento rok", od: den(r, 0, 1), do: den(r, 11, 31) },
  ];
}

const jeDatum = (s?: string) => Boolean(s && /^\d{4}-\d{2}-\d{2}$/.test(s) && naDate(s));

type RawReport = { riadky: Record<string, Hodnota>[]; osoby: string[] };
type RawVykazy = {
  zapisy: { klient: string; klient_nazov: string; poradca_meno: string; minuty: number }[];
  hovory: { klient: string; klient_nazov: string; poradca_meno: string; sekundy: number }[];
};

async function casPodlaKlientov(od: string, d: string, poradca: string): Promise<Record<string, Hodnota>[]> {
  const raw = await nacitaj<RawVykazy>("web_vykazy", { akcia: "zoznam", od, do: d, poradca });
  const mapa = new Map<string, { klient: string; poradcovia: Set<string>; zapisy: number; praca: number; hovory: number; cas: number }>();
  const klient = (id: string, nazov: string) => {
    const k = mapa.get(id) ?? { klient: nazov || "Bez klienta", poradcovia: new Set<string>(), zapisy: 0, praca: 0, hovory: 0, cas: 0 };
    mapa.set(id, k);
    return k;
  };
  for (const z of raw.zapisy) {
    const k = klient(z.klient, z.klient_nazov);
    k.zapisy += 1;
    k.praca += z.minuty * 60;
    k.poradcovia.add(z.poradca_meno);
  }
  for (const h of raw.hovory) {
    const k = klient(h.klient, h.klient_nazov);
    k.hovory += 1;
    k.cas += minutyHovoru(h.sekundy) * 60; // na celé minúty, rovnako ako vo výkazoch
    k.poradcovia.add(h.poradca_meno);
  }
  return [...mapa.values()]
    .map((k) => ({ ...k, poradcovia: [...k.poradcovia].join(", "), spolu: k.praca + k.cas }))
    .sort((a, b) => b.spolu - a.spolu);
}

export type FilterReportu = { od?: string; do?: string; rozpis?: string; poradca?: string; osoba?: string };

export async function nacitajReport(f: FilterReportu): Promise<Report> {
  await io();
  const volby = obdobia(teraz());
  const predvolene = volby[0]; // ako vo Frappe: tento týždeň
  let od = jeDatum(f.od) ? f.od! : predvolene.od;
  let d = jeDatum(f.do) ? f.do! : jeDatum(f.od) ? od : predvolene.do;
  if (od > d) [od, d] = [d, od];
  const rozpis = ROZPISY.find((r) => r.id === f.rozpis) ?? ROZPISY[0];
  const poradca = f.poradca ?? "";
  const osoba = rozpis.id === "klienti" ? "" : (f.osoba ?? "");

  let riadky: Record<string, Hodnota>[];
  let osoby: string[] = [];
  if (rozpis.id === "klienti") riadky = await casPodlaKlientov(od, d, poradca);
  else ({ riadky, osoby } = await nacitaj<RawReport>("web_report", { od, do: d, rozpis: FRAPPE_ROZPIS[rozpis.id], poradca, osoba }));

  // Prázdne stĺpce (napríklad Skupina) sa neukazujú, aby bola tabuľka čitateľná.
  const stlpce = STLPCE[rozpis.id].filter((s) => s.typ !== "text" || riadky.length === 0 || riadky.some((r) => r[s.kluc]));
  const sucty: Record<string, number> = {};
  for (const s of stlpce) if (s.sucet) sucty[s.kluc] = riadky.reduce((x, r) => x + Number(r[s.kluc] ?? 0), 0);

  return { od, do: d, rozpis: rozpis.id, nazov: rozpis.nazov, poradca, osoba, stlpce, riadky, sucty, osoby: osoby.map((o) => ({ id: o, meno: o })), obdobia: volby };
}

export const obdobieText = (r: { od: string; do: string }) => (r.od === r.do ? datumKratko(r.od) : `${datumKratko(r.od)} – ${datumKratko(r.do)}`);
