import "server-only";

import { io } from "next/cache";

import { hrefEmail, hrefHovor, hrefKlient } from "./cesty";
import { cas, datumACas, datumKratko, denStlpec, dlzka, kedy, mesiac, naDate, sklon, teraz } from "./datum";
import { frappeGet } from "./frappe";
import { prvaVeta } from "./text";
import { trvanie } from "./trvanie";

// ---------- Údaje z Frappe (server skript prehlad_klient) ----------

type RawHovor = {
  id: string;
  klient: string;
  poradca: string;
  poradca2: string;
  trvanie_s: number;
  kto_volal: string;
  konferencia: boolean;
  ai_stav: string;
  zhrnutie: string;
  zaciatok: string | null;
  koniec: string | null;
  ucastnici: { meno: string; email: string }[];
};

type RawKomunikacia = {
  id: string;
  medium: string;
  predmet: string;
  obsah: string;
  datum: string | null;
  odosielatel: string;
  smer: string;
  odkaz_doctype: string;
  odkaz_id: string;
  odpoved_na: string;
  poradcovia: string[];
};

type RawSprava = {
  datum: string | null;
  od: string;
  komu: string;
  typ: string;
  poradca: string;
  poradca2: string;
  skupina: string;
};

type RawDetail = {
  klient: { id: string; meno: string; email: string; znacka: string; zalozeny: string | null; poradcovia: string[] };
  poradcovia: Record<string, { meno: string; email: string }>;
  hovory: RawHovor[];
  komunikacia: RawKomunikacia[];
  spravy: RawSprava[];
  vykazy?: RawVykaz[];
};

type RawVykaz = {
  id: string;
  poradca: string;
  datum: string;
  minuty: number;
  uloha: string;
  email: string;
  hovor: string;
  popis: string;
};

// ---------- Tvar pre obrazovku (všetko už naformátované, dá sa poslať do prehliadača) ----------

export type Odsek = { nadpis: string | null; riadky: string[]; zoznam: boolean };

type Zaklad = { id: string; datum: string; den: string; cas: string; mesiac: string };

export type Uloha = {
  id: string;
  datum: string;
  kedy: string;
  nazov: string;
  riesitel: string | null;
  termin: string | null;
  trello: string | null;
  zdroj: { typ: "hovor" | "email"; id: string; popis: string } | null;
  /** Zapísaný čas na úlohe (minúty). */
  minuty: number;
};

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

export type PolozkaHovor = Zaklad & {
  typ: "hovor";
  nazov: string;
  bezTemy: boolean;
  uryvok: string;
  datumDlho: string;
  odseky: Odsek[];
  dlzka: string;
  sekundy: number;
  zmeskany: boolean;
  ktoVolal: string;
  poradcovia: string[];
  ucastnici: string[];
  konferencia: boolean;
  aiStav: string;
  ulohy: Uloha[];
};

export type PolozkaEmail = Zaklad & {
  typ: "email";
  predmet: string;
  od: string;
  odEmail: string;
  datumDlho: string;
  text: string;
  uryvok: string;
  poradcovia: string[];
  ulohy: Uloha[];
};

export type PolozkaUloha = Uloha & Zaklad & { typ: "uloha" };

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
  email: string;
  znacka: string;
  suhrn: {
    hovory: number;
    zmeskane: number;
    casNaHovoroch: string;
    priemerHovoru: string;
    emaily: number;
    ulohy: number;
    spravy: number;
    spravyOdKlienta: number;
    poslednyKontakt: string;
    prvyKontakt: string;
    zapisane: string;
    zapisaneMin: number;
    odpracovane: string;
  };
  zalozeny: string;
  poradcovia: PoradcaSuhrn[];
  polozky: Polozka[];
  hovory: PolozkaHovor[];
  emaily: PolozkaEmail[];
  ulohy: Uloha[];
  vykazy: ZapisKlienta[];
  pocty: { hovor: number; email: number; uloha: number; spravy: number };
};

// ---------- Pomocné ----------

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
  for (const blok of text.split(/\n\s*\n/)) {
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

/** Úloha z Trella zapísaná na os klienta: názov, riešiteľ, termín, odkaz na kartu, zdroj. */
export function castiUlohy(predmet: string, obsah: string) {
  const trello = /href="(https:\/\/trello\.com\/[^"]+)"/.exec(obsah)?.[1] ?? null;
  let riesitel: string | null = null;
  let termin: string | null = null;
  let zdrojTyp: string | null = null;
  let zdrojPredmet: string | null = null;
  for (const riadok of htmlNaText(obsah).split("\n")) {
    const [kluc, ...zvysok] = riadok.split(":");
    const hodnota = zvysok.join(":").trim();
    if (/^Rie[šs]ite[ľl]$/i.test(kluc.trim())) riesitel = hodnota;
    else if (/^Term[íi]n$/i.test(kluc.trim())) termin = hodnota;
    else if (/^Zdroj$/i.test(kluc.trim())) {
      const m = /^(hovor|e-mail)\s+„(.*)“$/.exec(hodnota);
      if (m) {
        zdrojTyp = m[1] === "hovor" ? "hovor" : "email";
        zdrojPredmet = m[2];
      }
    }
  }
  return {
    nazov: predmet.replace(/^Úloha:\s*/, ""),
    riesitel: riesitel && !/^na rozdelenie$/i.test(riesitel) ? riesitel : null,
    termin: termin && naDate(termin) ? datumKratko(termin) : null,
    trello,
    zdrojTyp,
    zdrojPredmet,
  };
}

function rozdelUlohu(k: RawKomunikacia, dnes: Date): Uloha & { zdrojTyp: string | null; zdrojPredmet: string | null } {
  return { id: k.id, datum: k.datum ?? "", kedy: kedy(k.datum, dnes), zdroj: null, minuty: 0, ...castiUlohy(k.predmet, k.obsah) };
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

export async function nacitajKlienta(id: string): Promise<KlientDetail> {
  const raw = await frappeGet<RawDetail>("prehlad_klient", { klient: id });
  await io(); // „dnes“ sa ráta pri každej návšteve, nie raz pri zostavení
  const dnes = teraz();
  const klientEmail = raw.klient.email.toLowerCase();
  const menoPoradcu = (p: string) => raw.poradcovia[p]?.meno ?? p;
  const poradcaPodlaEmailu = new Map(
    Object.entries(raw.poradcovia)
      .filter(([, p]) => p.email)
      .map(([id, p]) => [p.email, id] as const),
  );

  // Štatistika po poradcoch
  const statPoradcu = new Map<string, { hovory: number; cas: number; spravy: number; emaily: number; zapisane: number; posledny: string }>();
  const zapisPoradcu = (id: string, datum: string | null, co: "hovory" | "spravy" | "emaily", cas = 0) => {
    if (!id) return;
    const s = statPoradcu.get(id) ?? { hovory: 0, cas: 0, spravy: 0, emaily: 0, zapisane: 0, posledny: "" };
    s[co] += 1;
    s.cas += cas;
    if (datum && datum > s.posledny) s.posledny = datum;
    statPoradcu.set(id, s);
  };

  // Hovory
  const hovory = new Map<string, PolozkaHovor>();
  for (const h of raw.hovory) {
    if (!h.zaciatok) continue;
    const poradcovia = [h.poradca, h.poradca2, ...h.ucastnici.map((u) => poradcaPodlaEmailu.get(u.email) ?? "")]
      .filter((p, i, a) => p && a.indexOf(p) === i);
    const { tema, odseky } = h.ai_stav === "Hotové" && h.zhrnutie ? rozdelZhrnutie(h.zhrnutie) : { tema: null, odseky: [] };
    const prvyOdsek = odseky.find((o) => !o.nadpis && !o.zoznam);
    hovory.set(h.id, {
      typ: "hovor",
      ...zaklad(h.id, h.zaciatok, dnes),
      ...nazovHovoru(tema, h.trvanie_s, h.ai_stav),
      uryvok: prvyOdsek ? prvaVeta(prvyOdsek.riadky.join(" ")) : "",
      datumDlho: datumACas(h.zaciatok),
      odseky,
      dlzka: dlzka(h.trvanie_s),
      sekundy: h.trvanie_s,
      zmeskany: h.trvanie_s <= 0,
      ktoVolal: h.kto_volal === "Klient" ? "Klient" : h.kto_volal === "Poradca" ? "Poradca" : "",
      poradcovia: poradcovia.map(menoPoradcu),
      ucastnici: h.ucastnici.map((u) => u.meno || u.email).filter(Boolean),
      konferencia: h.konferencia,
      aiStav: h.ai_stav,
      ulohy: [],
    });
    for (const p of poradcovia) zapisPoradcu(p, h.zaciatok, "hovory", h.trvanie_s);
  }

  // Záznamy z časovej osi: zhrnutia hovorov (Phone), e-maily, úlohy
  const hovorPodlaZaznamu = new Map<string, string>();
  const telefonne: RawKomunikacia[] = [];
  const emaily = new Map<string, PolozkaEmail>();
  const emailyRaw: RawKomunikacia[] = [];
  const ulohyRaw: RawKomunikacia[] = [];
  for (const k of raw.komunikacia) {
    if (!k.datum) continue;
    if (k.medium === "Phone") {
      telefonne.push(k);
      if (k.odkaz_doctype === "Dennik hovorov" && hovory.has(k.odkaz_id)) hovorPodlaZaznamu.set(k.id, k.odkaz_id);
    } else if (k.medium === "Email") {
      emailyRaw.push(k);
      const text = htmlNaText(k.obsah);
      emaily.set(k.id, {
        typ: "email",
        ...zaklad(k.id, k.datum, dnes),
        predmet: k.predmet || "(bez predmetu)",
        od: !k.odosielatel || k.odosielatel.toLowerCase() === klientEmail ? raw.klient.meno : k.odosielatel,
        odEmail: k.odosielatel,
        datumDlho: datumACas(k.datum),
        text,
        uryvok: prvaVeta(text),
        poradcovia: k.poradcovia.map(menoPoradcu),
        ulohy: [],
      });
      for (const p of k.poradcovia) zapisPoradcu(p, k.datum, "emaily");
    } else if (k.medium === "Other" && k.predmet.startsWith("Úloha:")) {
      ulohyRaw.push(k);
    }
  }

  // Úlohy: priradiť k hovoru alebo mailu, z ktorého vznikli
  const ulohy: Uloha[] = [];
  const samostatne: PolozkaUloha[] = [];
  for (const k of ulohyRaw) {
    const { zdrojTyp, zdrojPredmet, ...u } = rozdelUlohu(k, dnes);
    let hovorId: string | undefined;
    let emailId: string | undefined;
    if (k.odpoved_na) {
      hovorId = hovorPodlaZaznamu.get(k.odpoved_na);
      if (!hovorId && emaily.has(k.odpoved_na)) emailId = k.odpoved_na;
    }
    if (!hovorId && !emailId && zdrojPredmet) {
      // staršie úlohy bez prepojenia: najbližší skorší hovor/mail s rovnakým predmetom
      const kandidati = (zdrojTyp === "hovor" ? telefonne : emailyRaw)
        .filter((z) => z.predmet === zdrojPredmet && (z.datum ?? "") <= u.datum)
        .sort((a, b) => (b.datum ?? "").localeCompare(a.datum ?? ""));
      const z = kandidati[0];
      if (z) {
        if (zdrojTyp === "hovor") hovorId = hovorPodlaZaznamu.get(z.id);
        else emailId = z.id;
      }
    }
    const hovor = hovorId ? hovory.get(hovorId) : undefined;
    const email = emailId ? emaily.get(emailId) : undefined;
    if (hovor) {
      u.zdroj = { typ: "hovor", id: hovor.id, popis: `hovoru ${datumKratko(hovor.datum)}` };
      hovor.ulohy.push(u);
    } else if (email) {
      u.zdroj = { typ: "email", id: email.id, popis: `e-mailu „${email.predmet}“` };
      email.ulohy.push(u);
    } else {
      samostatne.push({ ...u, ...zaklad(u.id, u.datum, dnes), typ: "uloha" });
    }
    ulohy.push(u);
  }

  // Zapísaný čas (výkazy poradcov): na úlohách, e-mailoch, hovoroch a po poradcoch
  const vykazyRaw = raw.vykazy ?? [];
  for (const u of ulohy) u.minuty = vykazyRaw.filter((v) => v.uloha === u.id).reduce((s, v) => s + v.minuty, 0);
  const vykazy: ZapisKlienta[] = vykazyRaw.map((v) => ({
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
        ? (emaily.get(v.email)?.predmet ?? "E-mail")
        : v.hovor
          ? (hovory.get(v.hovor)?.nazov ?? "Hovor")
          : "",
    popis: v.popis,
  }));
  for (const v of vykazyRaw) {
    if (!v.poradca) continue;
    const s = statPoradcu.get(v.poradca) ?? { hovory: 0, cas: 0, spravy: 0, emaily: 0, zapisane: 0, posledny: "" };
    s.zapisane += v.minuty;
    statPoradcu.set(v.poradca, s);
  }
  const zapisaneMin = vykazyRaw.reduce((s, v) => s + v.minuty, 0);

  // Úlohy pri hovore či maili v poradí, v akom vznikli (ako kroky v zhrnutí)
  for (const z of [...hovory.values(), ...emaily.values()]) z.ulohy.sort((a, b) => a.datum.localeCompare(b.datum));

  // Správy v chate: po dňoch (obsah sa na serveri neukladá, len počty)
  const spravyPoDnoch = new Map<string, PolozkaSpravy & { _poradcovia: Set<string> }>();
  let spravyOdKlienta = 0;
  for (const s of raw.spravy) {
    if (!s.datum) continue;
    const den = s.datum.slice(0, 10);
    const od = s.od === klientEmail;
    if (od) spravyOdKlienta += 1;
    const p = spravyPoDnoch.get(den) ?? {
      typ: "spravy" as const,
      ...zaklad(`spravy-${den}`, s.datum, dnes),
      pocet: 0,
      odKlienta: 0,
      odPoradcov: 0,
      subory: 0,
      poradcovia: [],
      _poradcovia: new Set<string>(),
    };
    p.pocet += 1;
    if (od) p.odKlienta += 1;
    else p.odPoradcov += 1;
    if (s.typ === "subor") p.subory += 1;
    if (s.datum > p.datum) p.datum = s.datum;
    for (const por of [s.poradca, s.poradca2]) if (por) p._poradcovia.add(por);
    spravyPoDnoch.set(den, p);
    zapisPoradcu(s.poradca, s.datum, "spravy");
  }
  const spravy: PolozkaSpravy[] = [...spravyPoDnoch.values()].map(({ _poradcovia, ...p }) => ({
    ...p,
    ...zaklad(p.id, p.datum, dnes),
    poradcovia: [..._poradcovia].map(menoPoradcu),
  }));

  // Časová os, najnovšie hore
  const polozky: Polozka[] = [...hovory.values(), ...emaily.values(), ...samostatne, ...spravy].sort((a, b) =>
    b.datum.localeCompare(a.datum),
  );

  const vsetkyHovory = [...hovory.values()];
  const casSpolu = raw.hovory.reduce((s, h) => s + (h.trvanie_s || 0), 0);
  const uskutocnene = vsetkyHovory.filter((h) => !h.zmeskany).length;
  const datumy = polozky.map((p) => p.datum).filter(Boolean);

  const poradcovia: PoradcaSuhrn[] = [...new Set([...raw.klient.poradcovia, ...statPoradcu.keys()])]
    .map((id) => {
      const s = statPoradcu.get(id) ?? { hovory: 0, cas: 0, spravy: 0, emaily: 0, zapisane: 0, posledny: "" };
      return {
        meno: menoPoradcu(id),
        hovory: s.hovory,
        casNaHovoroch: dlzka(s.cas),
        spravy: s.spravy,
        emaily: s.emaily,
        zapisane: s.zapisane ? trvanie(s.zapisane) : "",
        posledny: s.posledny ? kedy(s.posledny, dnes) : "",
        _posledny: s.posledny,
      };
    })
    .sort((a, b) => b._posledny.localeCompare(a._posledny))
    .map(({ _posledny, ...p }) => p);

  return {
    id: raw.klient.id,
    meno: raw.klient.meno,
    email: raw.klient.email,
    znacka: raw.klient.znacka,
    suhrn: {
      hovory: vsetkyHovory.length,
      zmeskane: vsetkyHovory.length - uskutocnene,
      casNaHovoroch: dlzka(casSpolu),
      priemerHovoru: uskutocnene ? dlzka(casSpolu / uskutocnene) : "–",
      emaily: emaily.size,
      ulohy: ulohy.length,
      spravy: raw.spravy.length,
      spravyOdKlienta,
      poslednyKontakt: datumy.length ? kedy(datumy[0], dnes) : "Zatiaľ žiadny",
      prvyKontakt: datumy.length ? datumKratko(datumy[datumy.length - 1]) : "",
      zapisane: trvanie(zapisaneMin),
      zapisaneMin,
      odpracovane: trvanie(zapisaneMin + Math.round(casSpolu / 60)),
    },
    zalozeny: datumKratko(raw.klient.zalozeny),
    poradcovia,
    polozky,
    hovory: vsetkyHovory,
    emaily: [...emaily.values()],
    ulohy: ulohy.sort((a, b) => b.datum.localeCompare(a.datum)),
    vykazy,
    pocty: { hovor: hovory.size, email: emaily.size, uloha: ulohy.length, spravy: raw.spravy.length },
  };
}

// ---------- Zoznam klientov (server skript prehlad_klienti) ----------

type RawZoznam = {
  pouzivatel: { email: string; meno: string };
  od30: string;
  suhrn: { klienti: number; hovory: number; cas_s: number; emaily: number; ulohy: number; spravy: number };
  klienti: {
    id: string;
    meno: string;
    email: string;
    znacka: string;
    poradcovia: string[];
    hovory: number;
    cas_s: number;
    emaily: number;
    ulohy: number;
    spravy: number;
    posledny_kontakt: string | null;
    posledny_typ: string | null;
  }[];
  posledne: {
    typ: "hovor" | "email" | "uloha" | "spravy";
    id?: string;
    klient: string;
    klient_meno: string;
    datum: string | null;
    text: string;
    tema?: string;
    trello?: string;
    trvanie_s?: number;
    pocet?: number;
  }[];
};

export type KlientRiadok = {
  id: string;
  meno: string;
  email: string;
  znacka: string;
  poradcovia: string[];
  hovory: number;
  casNaHovoroch: string;
  emaily: number;
  ulohy: number;
  spravy: number;
  poslednyKontakt: string;
  poslednyTyp: string | null;
  poslednyDatum: string;
};

export type Aktivita = {
  typ: "hovor" | "email" | "uloha" | "spravy";
  klientId: string;
  klient: string;
  den: string;
  cas: string;
  nazov: string;
  bezTemy: boolean;
  pozn: string;
  href: string;
  externy: boolean;
};

export type Prehlad = {
  meno: string;
  suhrn: { klienti: number; hovory: number; casNaHovoroch: string; emaily: number; ulohy: number; spravy: number };
  klienti: KlientRiadok[];
  posledne: Aktivita[];
};

export async function nacitajPrehlad(): Promise<Prehlad> {
  const raw = await frappeGet<RawZoznam>("prehlad_klienti");
  await io();
  const dnes = teraz();
  return {
    meno: raw.pouzivatel.meno,
    suhrn: {
      klienti: raw.suhrn.klienti,
      hovory: raw.suhrn.hovory,
      casNaHovoroch: dlzka(raw.suhrn.cas_s),
      emaily: raw.suhrn.emaily,
      ulohy: raw.suhrn.ulohy,
      spravy: raw.suhrn.spravy,
    },
    klienti: raw.klienti.map((k) => ({
      id: k.id,
      meno: k.meno,
      email: k.email,
      znacka: k.znacka,
      poradcovia: k.poradcovia,
      hovory: k.hovory,
      casNaHovoroch: dlzka(k.cas_s),
      emaily: k.emaily,
      ulohy: k.ulohy,
      spravy: k.spravy,
      poslednyKontakt: k.posledny_kontakt ? kedy(k.posledny_kontakt, dnes) : "zatiaľ bez kontaktu",
      poslednyTyp: k.posledny_typ,
      poslednyDatum: k.posledny_kontakt ?? "",
    })),
    posledne: raw.posledne.map((a): Aktivita => {
      const spolu = { typ: a.typ, klientId: a.klient, klient: a.klient_meno, den: denStlpec(a.datum, dnes), cas: cas(a.datum) };
      if (a.typ === "hovor") {
        const t = a.trvanie_s ?? 0;
        return {
          ...spolu,
          ...nazovHovoru(a.tema || null, t, a.tema ? "Hotové" : ""),
          pozn: t > 0 ? dlzka(t) : "",
          href: a.id ? hrefHovor(a.klient, a.id) : hrefKlient(a.klient),
          externy: false,
        };
      }
      if (a.typ === "email") {
        const href = a.id ? hrefEmail(a.klient, a.id) : hrefKlient(a.klient);
        return { ...spolu, nazov: a.text || "(bez predmetu)", bezTemy: false, pozn: "", href, externy: false };
      }
      if (a.typ === "uloha") {
        const nazov = a.text.replace(/^Úloha:\s*/, "");
        return { ...spolu, nazov, bezTemy: false, pozn: "", href: a.trello || hrefKlient(a.klient), externy: Boolean(a.trello) };
      }
      const n = a.pocet ?? 0;
      const nazov = `${n} ${sklon(n, "správa", "správy", "správ")} v chate`;
      return { ...spolu, nazov, bezTemy: false, pozn: "", href: hrefKlient(a.klient), externy: false };
    }),
  };
}
