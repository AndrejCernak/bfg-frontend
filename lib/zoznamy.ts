import "server-only";

import { io } from "next/cache";

import { hrefEmail, hrefHovor } from "./cesty";
import { cas, datumKratko, denStlpec, dlzka, teraz } from "./datum";
import { frappeGet } from "./frappe";
import { castiUlohy, htmlNaText, nazovHovoru } from "./klient";
import { prvaVeta } from "./text";
import { trvanie } from "./trvanie";

// Zoznamy naprieč všetkými klientmi (server skript prehlad_zoznam).

type Raw<T> = { typ: string; polozky: T[] };

type RawHovor = {
  id: string;
  klient: string;
  datum: string | null;
  trvanie_s: number;
  kto_volal: string;
  konferencia: boolean;
  poradcovia: string[];
  ai_stav: string;
  tema: string;
  ulohy: number;
};

type RawEmail = {
  id: string;
  klient: string;
  datum: string | null;
  predmet: string;
  odosielatel: string;
  obsah: string;
  ulohy: number;
};

type RawUloha = {
  id: string;
  klient: string;
  datum: string | null;
  predmet: string;
  obsah: string;
  trello: string;
  zdroj: { typ: "hovor" | "email"; id: string; predmet: string; datum: string | null } | null;
  cas_min?: number;
};

export type HovorRiadok = {
  id: string;
  href: string;
  klient: string;
  datum: string;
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
  datum: string;
  den: string;
  cas: string;
  predmet: string;
  uryvok: string;
  ulohy: number;
};

export type UlohaRiadok = {
  id: string;
  klient: string;
  klientId: string;
  zapisane: string | null;
  klientHref: string;
  datum: string;
  den: string;
  nazov: string;
  riesitel: string | null;
  termin: string | null;
  trello: string | null;
  zdroj: { popis: string; href: string } | null;
};

export async function nacitajHovory(): Promise<HovorRiadok[]> {
  const raw = await frappeGet<Raw<RawHovor>>("prehlad_zoznam", { typ: "hovory" });
  await io();
  const dnes = teraz();
  return raw.polozky
    .filter((h) => h.datum)
    .map((h) => ({
      id: h.id,
      href: hrefHovor(h.klient, h.id),
      klient: h.klient,
      datum: h.datum!,
      den: denStlpec(h.datum, dnes),
      cas: cas(h.datum),
      ...nazovHovoru(h.tema || null, h.trvanie_s, h.ai_stav),
      dlzka: h.trvanie_s > 0 ? dlzka(h.trvanie_s) : "",
      zmeskany: h.trvanie_s <= 0,
      poradcovia: h.poradcovia.join(", "),
      ulohy: h.ulohy,
    }));
}

export async function nacitajEmaily(): Promise<EmailRiadok[]> {
  const raw = await frappeGet<Raw<RawEmail>>("prehlad_zoznam", { typ: "emaily" });
  await io();
  const dnes = teraz();
  return raw.polozky
    .filter((e) => e.datum)
    .map((e) => ({
      id: e.id,
      href: hrefEmail(e.klient, e.id),
      klient: e.klient,
      datum: e.datum!,
      den: denStlpec(e.datum, dnes),
      cas: cas(e.datum),
      predmet: e.predmet || "(bez predmetu)",
      uryvok: prvaVeta(htmlNaText(e.obsah), 140),
      ulohy: e.ulohy,
    }));
}

export async function nacitajUlohy(): Promise<UlohaRiadok[]> {
  const raw = await frappeGet<Raw<RawUloha>>("prehlad_zoznam", { typ: "ulohy" });
  await io();
  const dnes = teraz();
  return raw.polozky
    .filter((u) => u.datum)
    .map((u) => {
      const c = castiUlohy(u.predmet, u.obsah);
      const z = u.zdroj;
      return {
        id: u.id,
        klient: u.klient,
        klientId: u.klient,
        zapisane: u.cas_min ? trvanie(u.cas_min) : null,
        klientHref: `/klient/${encodeURIComponent(u.klient)}`,
        datum: u.datum!,
        den: denStlpec(u.datum, dnes),
        nazov: c.nazov,
        riesitel: c.riesitel,
        termin: c.termin,
        trello: u.trello || c.trello,
        zdroj: z
          ? z.typ === "hovor"
            ? { popis: `hovoru ${datumKratko(z.datum)}`, href: hrefHovor(u.klient, z.id) }
            : { popis: `e-mailu „${z.predmet}“`, href: hrefEmail(u.klient, z.id) }
          : c.zdrojTyp
            ? { popis: c.zdrojTyp === "hovor" ? "hovoru" : `e-mailu „${c.zdrojPredmet}“`, href: `/klient/${encodeURIComponent(u.klient)}` }
            : null,
      };
    });
}
