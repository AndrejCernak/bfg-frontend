import "server-only";

import { io } from "next/cache";

import { hrefEmail, hrefHovor, hrefKlient, hrefUloha } from "./cesty";
import { datumKratko, mesiac as nazovMesiaca, nadpisDna, teraz } from "./datum";
import { nacitaj } from "./frappe";
import { minutyHovoru, trvanie } from "./trvanie";

// Výkazy času (server skript web_vykazy): zapísaná práca poradcov na úlohách, e-mailoch a hovoroch
// klientov + hovory s klientmi, ktorých čas sa ráta sám. Každý vidí čas všetkých.

type RawCiel = { typ: TypCiela; id: string; nazov: string; datum?: string | null };

type RawZapis = {
  id: string;
  poradca: string;
  poradca_meno: string;
  datum: string;
  minuty: number;
  klient: string;
  klient_nazov: string;
  ciel: RawCiel | null;
  popis: string;
  zapisane: string | null;
  /** Kto zápis urobil, ak nie samotný poradca (napr. vedenie za neho). */
  zapisal: string;
  moze_zmazat: boolean;
};

type RawHovor = {
  id: string;
  poradca: string;
  poradca_meno: string;
  datum: string | null;
  sekundy: number;
  klient: string;
  klient_nazov: string;
  tema: string;
};

type RawZoznam = { od: string; do: string; poradca: string; klient: string; zapisy: RawZapis[]; hovory: RawHovor[] };

export type TypCiela = "uloha" | "email" | "hovor";

export type RiadokVykazu = {
  kluc: string;
  id: string;
  datum: string;
  automaticky: boolean;
  minuty: number;
  trvanie: string;
  klientId: string;
  klient: string;
  klientHref: string | null;
  typ: TypCiela | null;
  nazov: string;
  href: string | null;
  popis: string;
  poradca: string;
  zapisal: string;
  mozeZmazat: boolean;
  poradie: string;
};

export type DenVykazu = { datum: string; nadpis: string; trvanie: string; riadky: RiadokVykazu[] };

export type SuhrnRiadok = { kluc: string; nazov: string; href?: string; zapisane: string; hovory: string; spolu: string };

export type Vykazy = {
  mesiac: { kluc: string; nazov: string; predosly: string; dalsi: string | null };
  poradca: string;
  klient: string;
  suhrn: { spolu: string; zapisane: string; hovory: string; klientov: number; zapisov: number; hovorov: number };
  dni: DenVykazu[];
  riadky: RiadokVykazu[];
  poKlientoch: SuhrnRiadok[];
  poPoradcoch: SuhrnRiadok[];
};

const BEZ_KLIENTA = "Bez klienta";

const kluMesiaca = (r: number, m: number) => `${r}-${String(m).padStart(2, "0")}`;

/** Názov toho, na čom sa pracovalo, a odkaz naň. */
function ciel(z: RawZapis): Pick<RiadokVykazu, "typ" | "nazov" | "href"> {
  const c = z.ciel;
  if (!c) return { typ: null, nazov: z.popis || "Práca pre klienta", href: null };
  if (c.typ === "uloha") {
    return { typ: "uloha", nazov: c.nazov, href: c.id ? hrefUloha(c.id) : null };
  }
  if (c.typ === "email") return { typ: "email", nazov: c.nazov || "(bez predmetu)", href: hrefEmail(c.id) };
  return { typ: "hovor", nazov: c.nazov || `Hovor ${datumKratko(c.datum)}`, href: z.klient ? hrefHovor(z.klient, c.id) : null };
}

export async function nacitajVykazy(f: { mesiac?: string; poradca?: string; klient?: string }): Promise<Vykazy> {
  await io();
  const dnes = teraz();
  const tento = kluMesiaca(dnes.getUTCFullYear(), dnes.getUTCMonth() + 1);
  const kluc = f.mesiac && /^\d{4}-(0[1-9]|1[0-2])$/.test(f.mesiac) && f.mesiac <= tento ? f.mesiac : tento;
  const [r, m] = kluc.split("-").map(Number);
  const poslednyDen = new Date(Date.UTC(r, m, 0)).getUTCDate();

  const raw = await nacitaj<RawZoznam>("web_vykazy", {
    akcia: "zoznam",
    od: `${kluc}-01`,
    do: `${kluc}-${String(poslednyDen).padStart(2, "0")}`,
    poradca: f.poradca ?? "",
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
      klientId: z.klient,
      klient: z.klient_nazov || BEZ_KLIENTA,
      klientHref: z.klient ? hrefKlient(z.klient) : null,
      ...ciel(z),
      popis: z.ciel ? z.popis : "",
      poradca: z.poradca_meno,
      zapisal: z.zapisal,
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
          klientId: h.klient,
          klient: h.klient_nazov,
          klientHref: hrefKlient(h.klient),
          typ: "hovor" as const,
          nazov: h.tema || "Hovor bez zhrnutia",
          href: hrefHovor(h.klient, h.id),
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
    mesiac: { kluc, nazov: nazovMesiaca(`${kluc}-01`), predosly, dalsi: dalsi <= tento ? dalsi : null },
    poradca: raw.poradca,
    klient: raw.klient,
    suhrn: {
      spolu: trvanie(zapisaneMin + hovoryMin),
      zapisane: trvanie(zapisaneMin),
      hovory: trvanie(hovoryMin),
      klientov: new Set(riadky.map((x) => x.klientId).filter(Boolean)).size,
      zapisov: raw.zapisy.length,
      hovorov: riadky.filter((x) => x.automaticky).length,
    },
    dni,
    riadky,
    poKlientoch: suhrnPodla((x) => [x.klientId, x.klient, x.klientHref ?? undefined]),
    poPoradcoch: suhrnPodla((x) => [x.poradca, x.poradca, undefined]),
  };
}
