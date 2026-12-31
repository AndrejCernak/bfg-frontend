import { hrefEmail, hrefHovor, hrefInternyHovor, hrefKlient } from "./cesty";
import { datumKratko, kedy } from "./datum";
import { trvanie } from "./trvanie";

// Úloha vo Frappe (doctype Uloha, server skript web_ulohy) a jej podoba na obrazovke.
// Bez „server-only“: rovnaký tvar používa aj okno úlohy v prehliadači.

export type StavUlohy = "Aktívna" | "Dokončená" | "Zrušená";

export type RawUloha = {
  id: string;
  nazov: string;
  popis: string;
  stav: StavUlohy;
  firma: string;
  firma_nazov: string;
  riesitel: string;
  riesitel_meno: string;
  termin: string;
  vytvorena: string | null;
  vytvoril: string;
  uzavreta: string | null;
  uzavrel: string;
  /** `klient` má len hovor: pri kom sa nájde. Prázdne = hovor medzi poradcami. */
  zdroj: { typ: "hovor" | "email"; id: string; nazov: string; datum: string | null; klient?: string } | null;
  minuty: number;
  zapisy?: { id: string; poradca_meno: string; datum: string; minuty: number; popis: string }[];
};

export type ZapisNaZazname = { id: string; poradca: string; datum: string; trvanie: string; popis: string };

export type Uloha = {
  id: string;
  nazov: string;
  popis: string;
  stav: StavUlohy;
  klientId: string;
  klient: string;
  klientHref: string | null;
  riesitelId: string;
  riesitel: string;
  /** „RRRR-MM-DD“ alebo prázdne. */
  termin: string;
  terminText: string;
  poTermine: boolean;
  datum: string;
  vytvorena: string;
  vytvoril: string;
  uzavreta: string;
  zdroj: { typ: "hovor" | "email"; popis: string; href: string } | null;
  minuty: number;
  cas: string;
  zapisy: ZapisNaZazname[];
};

export const naZapisy = (z: RawUloha["zapisy"]): ZapisNaZazname[] =>
  (z ?? []).map((x) => ({ id: x.id, poradca: x.poradca_meno, datum: datumKratko(x.datum), trvanie: trvanie(x.minuty), popis: x.popis }));

export function naUlohu(u: RawUloha, dnes: Date): Uloha {
  const z = u.zdroj;
  return {
    id: u.id,
    nazov: u.nazov,
    popis: u.popis,
    stav: u.stav,
    klientId: u.firma,
    klient: u.firma_nazov,
    klientHref: u.firma ? hrefKlient(u.firma) : null,
    riesitelId: u.riesitel,
    riesitel: u.riesitel_meno,
    termin: u.termin,
    terminText: u.termin ? datumKratko(u.termin) : "",
    poTermine: u.stav === "Aktívna" && Boolean(u.termin) && u.termin < dnes.toISOString().slice(0, 10),
    datum: u.vytvorena ?? "",
    vytvorena: kedy(u.vytvorena, dnes),
    vytvoril: u.vytvoril,
    uzavreta: u.uzavreta ? `${kedy(u.uzavreta, dnes)}${u.uzavrel ? `, ${u.uzavrel}` : ""}` : "",
    zdroj: z
      ? z.typ === "email"
        ? { typ: "email", popis: z.nazov || "E-mail bez predmetu", href: hrefEmail(z.id) }
        : { typ: "hovor", popis: z.nazov || `Hovor ${datumKratko(z.datum)}`, href: z.klient ? hrefHovor(z.klient, z.id) : hrefInternyHovor(z.id) }
      : null,
    minuty: u.minuty,
    cas: u.minuty ? trvanie(u.minuty) : "",
    zapisy: naZapisy(u.zapisy),
  };
}
