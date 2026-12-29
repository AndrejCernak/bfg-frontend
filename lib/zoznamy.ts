import "server-only";

import { io } from "next/cache";

import { hrefEmail, hrefHovor } from "./cesty";
import { cas, datumACas, denStlpec, dlzka, teraz } from "./datum";
import { nacitaj } from "./frappe";
import { type RawEmail, type RawHovor, htmlNaText, nazovHovoru } from "./klient";
import { prvaVeta } from "./text";
import { type RawUloha, type StavUlohy, type Uloha, type ZapisNaZazname, naUlohu, naZapisy } from "./ulohy";

// Zoznamy naprieč všetkými klientmi (server skripty web_zoznam, web_email, web_ulohy).

export type HovorRiadok = {
  id: string;
  href: string;
  klient: string;
  den: string;
  cas: string;
  nazov: string;
  bezTemy: boolean;
  dlzka: string;
  zmeskany: boolean;
  poradcovia: string;
  ulohy: number;
};

export type EmailRiadok = {
  id: string;
  href: string;
  klient: string;
  od: string;
  /** Prázdne pri prijatom e-maile, inak adresy, na ktoré ho poradca poslal. */
  komu: string;
  odoslany: boolean;
  navrh: string;
  den: string;
  cas: string;
  predmet: string;
  uryvok: string;
  ulohy: number;
};

export async function nacitajHovory(): Promise<HovorRiadok[]> {
  const raw = await nacitaj<{ polozky: (RawHovor & { klient_nazov: string; ulohy: number })[] }>("web_zoznam", { typ: "hovory" });
  await io();
  const dnes = teraz();
  return raw.polozky
    .filter((h) => h.datum)
    .map((h) => ({
      id: h.id,
      href: hrefHovor(h.firma, h.id),
      klient: h.klient_nazov,
      den: denStlpec(h.datum, dnes),
      cas: cas(h.datum),
      ...nazovHovoru(h.tema || null, h.sekundy, h.ai_stav),
      dlzka: h.sekundy > 0 ? dlzka(h.sekundy) : "",
      zmeskany: h.sekundy <= 0,
      poradcovia: h.poradcovia.join(", "),
      ulohy: h.ulohy,
    }));
}

export type StavEmailov = "zaradene" | "nezaradene" | "skryte";

type RawEmailZoznam = RawEmail & { klient_nazov: string; navrh_nazov: string; ulohy: number };

export async function nacitajEmaily(stav: StavEmailov): Promise<EmailRiadok[]> {
  const raw = await nacitaj<{ polozky: RawEmailZoznam[] }>("web_zoznam", { typ: "emaily", stav });
  await io();
  const dnes = teraz();
  return raw.polozky
    .filter((e) => e.datum)
    .map((e) => ({
      id: e.id,
      href: hrefEmail(e.id),
      klient: e.klient_nazov,
      od: e.odosielatel,
      komu: e.komu,
      odoslany: e.odoslany,
      navrh: e.navrh_nazov,
      den: denStlpec(e.datum, dnes),
      cas: cas(e.datum),
      predmet: e.predmet || "(bez predmetu)",
      uryvok: prvaVeta(htmlNaText(e.obsah), 140),
      ulohy: e.ulohy,
    }));
}

export type EmailDetail = {
  id: string;
  predmet: string;
  od: string;
  komu: string;
  odoslany: boolean;
  datum: string;
  text: string;
  klientId: string;
  klient: string;
  /** Ako sa zaradil (podľa domény, ručne…). */
  sposob: string;
  stav: "zaradeny" | "nezaradeny" | "skryty";
  navrhId: string;
  navrh: string;
  zapamatatAdresu: boolean;
  zapamatatDomenu: string;
  ulohy: Uloha[];
  zapisy: ZapisNaZazname[];
};

type RawEmailDetail = Omit<RawEmailZoznam, "ulohy"> & {
  adresa: string;
  zapamatat_adresu: boolean;
  zapamatat_domenu: string;
  ulohy: RawUloha[];
  zapisy: RawUloha["zapisy"];
};

export async function nacitajEmail(id: string): Promise<EmailDetail> {
  const e = await nacitaj<RawEmailDetail>("web_email", { akcia: "detail", id });
  await io();
  const dnes = teraz();
  return {
    id: e.id,
    predmet: e.predmet || "(bez predmetu)",
    od: e.odosielatel,
    komu: e.komu,
    odoslany: e.odoslany,
    datum: datumACas(e.datum),
    text: htmlNaText(e.obsah),
    klientId: e.firma ?? "",
    klient: e.klient_nazov,
    sposob: e.sposob,
    stav: e.firma ? "zaradeny" : e.stav === "Skrytý" ? "skryty" : "nezaradeny",
    navrhId: e.navrh,
    navrh: e.navrh_nazov,
    zapamatatAdresu: e.zapamatat_adresu,
    zapamatatDomenu: e.zapamatat_domenu,
    ulohy: e.ulohy.map((u) => naUlohu(u, dnes)).reverse(),
    zapisy: naZapisy(e.zapisy),
  };
}

export async function nacitajUlohy(filter: { stav?: StavUlohy; riesitel?: string } = {}): Promise<Uloha[]> {
  const raw = await nacitaj<{ ulohy: RawUloha[] }>("web_ulohy", { akcia: "zoznam", ...filter });
  await io();
  const dnes = teraz();
  return raw.ulohy.map((u) => naUlohu(u, dnes));
}
