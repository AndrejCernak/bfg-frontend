import "server-only";

import { io } from "next/cache";
import { cache } from "react";

import { hrefEmail, hrefHovor, hrefKlient, hrefNahravka } from "./cesty";
import { cas, datumACas, datumKratko, denStlpec, dlzka, kedy, mesiac, teraz } from "./datum";
import { nacitaj } from "./frappe";
import { prvaVeta } from "./text";
import { trvanie } from "./trvanie";
import { type RawUloha, type Uloha, naUlohu } from "./ulohy";

// Klient = firma (doctype Firma). Patria k nej ľudia z mobilnej appky, e-mailové adresy, domény, IČO a kontext.

// ---------- Údaje z Frappe (server skript web_klient) ----------

/** Poznámka, ktorú poradca nadiktoval po hovore (doctype Diktat). */
export type RawDiktat = { id: string; poradca_meno: string; stav: string; sekundy: number; prepis: string; nahravka: boolean; datum: string | null };

export type RawHovor = {
  id: string;
  /** null = hovor medzi poradcami */
  firma: string | null;
  firmy: string[];
  osoba: string;
  poradcovia: string[];
  sekundy: number;
  kto_volal: string;
  konferencia: boolean;
  ai_stav: string;
  tema: string;
  zhrnutie: string;
  datum: string | null;
  ucastnici: { meno: string; email: string }[];
  diktaty?: RawDiktat[];
};

export type RawEmail = {
  id: string;
  firma: string | null;
  predmet: string;
  obsah: string;
  datum: string | null;
  odosielatel: string;
  /** Poslal ho poradca klientovi; `komu` sú adresy príjemcov. */
  odoslany: boolean;
  komu: string;
  stav: string;
  sposob: string;
  navrh: string;
  poradcovia: string[];
};

type RawDetail = {
  klient: {
    id: string;
    meno: string;
    znacka: string;
    kontext: string;
    zalozeny: string | null;
    osoby: { id: string; email: string }[];
    poradcovia: string[];
    identifikatory: { typ: string; hodnota: string }[];
  };
  poradcovia: Record<string, string>;
  hovory: RawHovor[];
  emaily: RawEmail[];
  ulohy: RawUloha[];
  spravy: { datum: string | null; od_klienta: boolean; typ: string; poradca: string; poradca2: string }[];
  vykazy: { id: string; poradca: string; datum: string; minuty: number; uloha: string; email: string; hovor: string; popis: string }[];
};

// ---------- Tvar pre obrazovku (všetko už naformátované, dá sa poslať do prehliadača) ----------

export type Odsek = { nadpis: string | null; riadky: string[]; zoznam: boolean };

type Zaklad = { id: string; datum: string; den: string; cas: string; mesiac: string };

/** Zápis času na klientovi (z výkazov poradcov). */
export type ZapisKlienta = {
  id: string;
  poradca: string;
  datum: string;
  den: string;
  minuty: number;
  trvanie: string;
  uloha: string;
  email: string;
  hovor: string;
  /** Na čom sa pracovalo (názov úlohy, predmet e-mailu, téma hovoru). */
  ciel: string;
  popis: string;
};

export type Diktat = { id: string; poradca: string; cas: string; dlzka: string; stav: string; prepis: string; nahravka: string | null };

export type PolozkaHovor = Zaklad & {
  typ: "hovor";
  nazov: string;
  bezTemy: boolean;
  datumDlho: string;
  odseky: Odsek[];
  dlzka: string;
  sekundy: number;
  zmeskany: boolean;
  ktoVolal: string;
  osoba: string;
  poradcovia: string[];
  ucastnici: string[];
  konferencia: boolean;
  aiStav: string;
  ulohy: Uloha[];
  diktaty: Diktat[];
};

export type PolozkaEmail = Zaklad & { typ: "email"; predmet: string; od: string; odoslany: boolean; komu: string; uryvok: string; ulohy: Uloha[] };

export type PolozkaUloha = Zaklad & { typ: "uloha"; uloha: Uloha };

export type PolozkaSpravy = Zaklad & {
  typ: "spravy";
  pocet: number;
  odKlienta: number;
  odPoradcov: number;
  subory: number;
  poradcovia: string[];
};

export type Polozka = PolozkaHovor | PolozkaEmail | PolozkaUloha | PolozkaSpravy;

export type PoradcaSuhrn = {
  meno: string;
  hovory: number;
  casNaHovoroch: string;
  spravy: number;
  emaily: number;
  posledny: string;
  zapisane: string;
};

export type KlientDetail = {
  id: string;
  meno: string;
  znacka: string;
  kontext: string;
  osoby: { id: string; email: string }[];
  identifikatory: { typ: string; hodnota: string }[];
  suhrn: {
    hovory: number;
    casNaHovoroch: string;
    emaily: number;
    ulohy: number;
    aktivne: number;
    spravy: number;
    spravyOdKlienta: number;
    poslednyKontakt: string;
    prvyKontakt: string;
    zapisane: string;
    zapisaneMin: number;
    odpracovane: string;
  };
  poradcovia: PoradcaSuhrn[];
  polozky: Polozka[];
  hovory: PolozkaHovor[];
  ulohy: Uloha[];
  vykazy: ZapisKlienta[];
};

// ---------- Pomocné ----------

export const naDiktaty = (diktaty: RawDiktat[] = []): Diktat[] =>
  diktaty.map((d) => ({
    id: d.id,
    poradca: d.poradca_meno,
    cas: datumACas(d.datum),
    dlzka: dlzka(d.sekundy),
    stav: d.stav,
    prepis: d.prepis,
    nahravka: d.nahravka ? hrefNahravka(d.id) : null,
  }));

const ENTITY: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function htmlNaText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h\d)>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const kod = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(kod) ? String.fromCodePoint(kod) : m;
      }
      return ENTITY[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Zhrnutie od AI zapisovateľa: „Téma: …“, „Zhrnutie: …“, „Dohodnuté kroky:\n- …“. */
function rozdelZhrnutie(text: string): { tema: string | null; odseky: Odsek[] } {
  let tema: string | null = null;
  const odseky: Odsek[] = [];
  // Prázdny riadok medzi časťami AI niekedy vynechá, preto novú časť začína aj jej nadpis.
  for (const blok of text.split(/\n\s*\n|\n(?=\s*(?:t[ée]ma|zhrnutie|dohodnuté kroky|dôležité údaje)\s*:)/i)) {
    const riadky = blok.split("\n").map((r) => r.trim()).filter(Boolean);
    if (riadky.length === 0) continue;
    let nadpis: string | null = null;
    const m = /^([A-Za-zÀ-ž][^:\n]{1,40}):\s*(.*)$/.exec(riadky[0]);
    if (m) {
      nadpis = m[1];
      riadky[0] = m[2];
    }
    const obsah = riadky.filter(Boolean);
    if (nadpis && /^t[ée]ma$/i.test(nadpis) && !tema) {
      tema = obsah.join(" ").replace(/\.$/, "");
      continue;
    }
    const zoznam = obsah.length > 0 && obsah.every((r) => /^[-•*]\s+/.test(r));
    odseky.push({
      nadpis: nadpis && /^zhrnutie$/i.test(nadpis) ? null : nadpis,
      riadky: zoznam ? obsah.map((r) => r.replace(/^[-•*]\s+/, "")) : obsah,
      zoznam,
    });
  }
  return { tema, odseky };
}

/** Názov hovoru do zoznamu: téma zo zhrnutia, inak čo sa s hovorom stalo. */
export function nazovHovoru(tema: string | null, trvanie_s: number, aiStav: string): { nazov: string; bezTemy: boolean } {
  if (tema) return { nazov: tema, bezTemy: false };
  if (trvanie_s <= 0) return { nazov: "Nezdvihnutý hovor", bezTemy: true };
  if (aiStav === "Čaká") return { nazov: "Zhrnutie sa ešte pripravuje", bezTemy: true };
  return { nazov: "Hovor bez zhrnutia", bezTemy: true };
}

const zaklad = (id: string, datum: string, dnes: Date): Zaklad => ({
  id,
  datum,
  den: denStlpec(datum, dnes),
  cas: cas(datum),
  mesiac: mesiac(datum),
});

// ---------- Načítanie a úprava detailu klienta ----------

export const nacitajKlienta = cache(async (id: string): Promise<KlientDetail> => {
  const raw = await nacitaj<RawDetail>("web_klient", { klient: id });
  await io(); // „dnes“ sa ráta pri každej návšteve, nie raz pri zostavení
  const dnes = teraz();
  const menoPoradcu = (p: string) => raw.poradcovia[p] ?? p;
  const osobaPodlaEmailu = new Map(raw.klient.osoby.filter((o) => o.email).map((o) => [o.email.toLowerCase(), o.id] as const));

  // Štatistika po poradcoch
  const prazdna = () => ({ hovory: 0, cas: 0, spravy: 0, emaily: 0, zapisane: 0, posledny: "" });
  const statPoradcu = new Map<string, ReturnType<typeof prazdna>>();
  const poradca = (pid: string) => {
    const s = statPoradcu.get(pid) ?? prazdna();
    statPoradcu.set(pid, s);
    return s;
  };
  const zapisPoradcu = (pid: string, datum: string | null, co: "hovory" | "spravy" | "emaily", sekundy = 0) => {
    if (!pid) return;
    const s = poradca(pid);
    s[co] += 1;
    s.cas += sekundy;
    if (datum && datum > s.posledny) s.posledny = datum;
  };

  const ulohy = raw.ulohy.map((u) => naUlohu(u, dnes));
  const ulohyZ = (typ: "hovor" | "email", zdroj: string) =>
    ulohy.filter((_, i) => raw.ulohy[i].zdroj?.typ === typ && raw.ulohy[i].zdroj?.id === zdroj).reverse();

  const hovory: PolozkaHovor[] = raw.hovory
    .filter((h) => h.datum)
    .map((h) => {
      const { tema, odseky } = h.ai_stav === "Hotové" && h.zhrnutie ? rozdelZhrnutie(h.zhrnutie) : { tema: null, odseky: [] };
      for (const p of h.poradcovia) zapisPoradcu(p, h.datum, "hovory", h.sekundy);
      return {
        typ: "hovor",
        ...zaklad(h.id, h.datum!, dnes),
        ...nazovHovoru(tema, h.sekundy, h.ai_stav),
        datumDlho: datumACas(h.datum),
        odseky,
        dlzka: dlzka(h.sekundy),
        sekundy: h.sekundy,
        zmeskany: h.sekundy <= 0,
        ktoVolal: h.kto_volal === "Klient" ? "Klient" : h.kto_volal === "Poradca" ? "Poradca" : "",
        osoba: h.osoba,
        poradcovia: h.poradcovia.map(menoPoradcu),
        ucastnici: h.ucastnici.map((u) => u.meno || u.email).filter(Boolean),
        konferencia: h.konferencia,
        aiStav: h.ai_stav,
        ulohy: ulohyZ("hovor", h.id),
        diktaty: naDiktaty(h.diktaty),
      };
    });

  const emaily: PolozkaEmail[] = raw.emaily
    .filter((e) => e.datum)
    .map((e) => {
      for (const p of e.poradcovia) zapisPoradcu(p, e.datum, "emaily");
      return {
        typ: "email",
        ...zaklad(e.id, e.datum!, dnes),
        predmet: e.predmet || "(bez predmetu)",
        od: osobaPodlaEmailu.get(e.odosielatel.toLowerCase()) ?? e.odosielatel,
        odoslany: e.odoslany,
        komu: osobaPodlaEmailu.get(e.komu.toLowerCase()) ?? e.komu,
        uryvok: prvaVeta(htmlNaText(e.obsah)),
        ulohy: ulohyZ("email", e.id),
      };
    });

  // Úlohy vytvorené ručne alebo z hovoru medzi poradcami majú na osi vlastný riadok, ostatné sú pri hovore či maili.
  const zobrazene = new Set([...hovory, ...emaily].map((x) => x.id));
  const samostatne: PolozkaUloha[] = ulohy
    .filter((u, i) => !zobrazene.has(raw.ulohy[i].zdroj?.id ?? "") && u.datum)
    .map((u) => ({ typ: "uloha", ...zaklad(u.id, u.datum, dnes), uloha: u }));

  // Zapísaný čas (výkazy poradcov)
  const vykazy: ZapisKlienta[] = raw.vykazy.map((v) => {
    if (v.poradca) poradca(v.poradca).zapisane += v.minuty;
    return {
      id: v.id,
      poradca: menoPoradcu(v.poradca),
      datum: v.datum,
      den: denStlpec(v.datum, dnes),
      minuty: v.minuty,
      trvanie: trvanie(v.minuty),
      uloha: v.uloha,
      email: v.email,
      hovor: v.hovor,
      ciel: v.uloha
        ? (ulohy.find((u) => u.id === v.uloha)?.nazov ?? "Úloha")
        : v.email
          ? (emaily.find((e) => e.id === v.email)?.predmet ?? "E-mail")
          : v.hovor
            ? (hovory.find((h) => h.id === v.hovor)?.nazov ?? "Hovor")
            : "",
      popis: v.popis,
    };
  });
  const zapisaneMin = vykazy.reduce((s, v) => s + v.minuty, 0);

  // Správy v chate: po dňoch (obsah sa na serveri neukladá, len počty)
  const spravyPoDnoch = new Map<string, PolozkaSpravy>();
  let spravyOdKlienta = 0;
  for (const s of raw.spravy) {
    if (!s.datum) continue;
    const den = s.datum.slice(0, 10);
    if (s.od_klienta) spravyOdKlienta += 1;
    const p: PolozkaSpravy = spravyPoDnoch.get(den) ?? {
      typ: "spravy",
      ...zaklad(`spravy-${den}`, s.datum, dnes),
      pocet: 0,
      odKlienta: 0,
      odPoradcov: 0,
      subory: 0,
      poradcovia: [],
    };
    p.pocet += 1;
    if (s.od_klienta) p.odKlienta += 1;
    else p.odPoradcov += 1;
    if (s.typ === "subor") p.subory += 1;
    if (s.datum > p.datum) Object.assign(p, zaklad(p.id, s.datum, dnes));
    for (const m of [s.poradca, s.poradca2]) if (m && !p.poradcovia.includes(menoPoradcu(m))) p.poradcovia.push(menoPoradcu(m));
    spravyPoDnoch.set(den, p);
    zapisPoradcu(s.poradca, s.datum, "spravy");
  }

  // Časová os, najnovšie hore
  const polozky: Polozka[] = [...hovory, ...emaily, ...samostatne, ...spravyPoDnoch.values()].sort((a, b) =>
    b.datum.localeCompare(a.datum),
  );
  const kontakty = polozky.filter((p) => p.typ !== "uloha").map((p) => p.datum);
  const casSpolu = raw.hovory.reduce((s, h) => s + (h.sekundy || 0), 0);

  const poradcovia: PoradcaSuhrn[] = [...new Set([...raw.klient.poradcovia, ...statPoradcu.keys()])]
    .map((pid) => ({ pid, s: statPoradcu.get(pid) ?? prazdna() }))
    .sort((a, b) => b.s.posledny.localeCompare(a.s.posledny))
    .map(({ pid, s }) => ({
      meno: menoPoradcu(pid),
      hovory: s.hovory,
      casNaHovoroch: dlzka(s.cas),
      spravy: s.spravy,
      emaily: s.emaily,
      zapisane: s.zapisane ? trvanie(s.zapisane) : "",
      posledny: s.posledny ? kedy(s.posledny, dnes) : "",
    }));

  return {
    id: raw.klient.id,
    meno: raw.klient.meno,
    znacka: raw.klient.znacka,
    kontext: raw.klient.kontext,
    osoby: raw.klient.osoby,
    identifikatory: raw.klient.identifikatory,
    suhrn: {
      hovory: hovory.length,
      casNaHovoroch: dlzka(casSpolu),
      emaily: emaily.length,
      ulohy: ulohy.filter((u) => u.stav !== "Zrušená").length,
      aktivne: ulohy.filter((u) => u.stav === "Aktívna").length,
      spravy: raw.spravy.length,
      spravyOdKlienta,
      poslednyKontakt: kontakty.length ? kedy(kontakty[0], dnes) : "Zatiaľ žiadny",
      prvyKontakt: kontakty.length ? datumKratko(kontakty[kontakty.length - 1]) : "",
      zapisane: trvanie(zapisaneMin),
      zapisaneMin,
      odpracovane: trvanie(zapisaneMin + Math.round(casSpolu / 60)),
    },
    poradcovia,
    polozky,
    hovory,
    ulohy,
    vykazy,
  };
});

// ---------- Zoznam klientov (server skript web_klienti) ----------

type RawZoznam = {
  suhrn: { klienti: number; hovory: number; cas_s: number; emaily: number; ulohy: number; spravy: number };
  klienti: {
    id: string;
    meno: string;
    znacka: string;
    adresy: string[];
    osoby: string[];
    poradcovia: string[];
    hovory: number;
    cas_s: number;
    emaily: number;
    ulohy: number;
    aktivne: number;
    spravy: number;
    posledny_kontakt: string | null;
  }[];
  posledne: { typ: "hovor" | "email"; id: string; klient: string; klient_meno: string; datum: string | null; text: string; trvanie_s: number }[];
};

export type KlientRiadok = {
  id: string;
  meno: string;
  znacka: string;
  /** E-maily, domény a iné údaje, podľa ktorých sa klient spozná. */
  adresy: string[];
  osoby: string[];
  poradcovia: string[];
  hovory: number;
  emaily: number;
  aktivne: number;
  spravy: number;
  poslednyKontakt: string;
  poslednyDatum: string;
};

export type Aktivita = {
  id: string;
  typ: "hovor" | "email";
  klient: string;
  den: string;
  cas: string;
  nazov: string;
  bezTemy: boolean;
  pozn: string;
  href: string;
};

export type Prehlad = {
  suhrn: { klienti: number; hovory: number; casNaHovoroch: string; emaily: number; ulohy: number; spravy: number };
  klienti: KlientRiadok[];
  posledne: Aktivita[];
};

export async function nacitajPrehlad(): Promise<Prehlad> {
  const raw = await nacitaj<RawZoznam>("web_klienti");
  await io();
  const dnes = teraz();
  const { cas_s, ...suhrn } = raw.suhrn;
  return {
    suhrn: { ...suhrn, casNaHovoroch: dlzka(cas_s) },
    klienti: raw.klienti.map((k) => ({
      id: k.id,
      meno: k.meno,
      znacka: k.znacka,
      adresy: k.adresy,
      osoby: k.osoby,
      poradcovia: k.poradcovia,
      hovory: k.hovory,
      emaily: k.emaily,
      aktivne: k.aktivne,
      spravy: k.spravy,
      poslednyKontakt: k.posledny_kontakt ? kedy(k.posledny_kontakt, dnes) : "zatiaľ bez kontaktu",
      poslednyDatum: k.posledny_kontakt ?? "",
    })),
    posledne: raw.posledne.map((a): Aktivita => {
      const spolu = { id: a.id, typ: a.typ, klient: a.klient_meno || "Nezaradený", den: denStlpec(a.datum, dnes), cas: cas(a.datum) };
      if (a.typ === "email") return { ...spolu, nazov: a.text || "(bez predmetu)", bezTemy: false, pozn: "", href: hrefEmail(a.id) };
      return {
        ...spolu,
        ...nazovHovoru(a.text || null, a.trvanie_s, a.text ? "Hotové" : ""),
        pozn: a.trvanie_s > 0 ? dlzka(a.trvanie_s) : "",
        href: a.klient ? hrefHovor(a.klient, a.id) : hrefKlient(a.klient),
      };
    }),
  };
}

// ---------- Úprava klienta (server skript web_firma) ----------

export const DRUHY_UDAJOV = ["E-mail", "Doména", "IČO", "DIČ", "Iné"] as const;

export type UdajeKlienta = {
  id: string;
  nazov: string;
  kontext: string;
  identifikatory: { typ: string; hodnota: string }[];
  osoby: string[];
  /** Všetci ľudia z mobilnej appky a klient, ku ktorému teraz patria. */
  ludia: { id: string; email: string; firma: string; firma_nazov: string }[];
};

export const nacitajUdaje = (id?: string) => nacitaj<UdajeKlienta>("web_firma", { akcia: "udaje", id: id ?? "" });
