import "server-only";

import { io } from "next/cache";

import { cas, datumKratko, dlzka, kedy, nadpisDna, naDate, teraz } from "./datum";
import { frappeGet } from "./frappe";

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
};

// ---------- Tvar pre obrazovku (všetko už naformátované, dá sa poslať do prehliadača) ----------

export type Odsek = { nadpis: string | null; riadky: string[]; zoznam: boolean };

export type Uloha = {
  id: string;
  datum: string;
  kedy: string;
  nazov: string;
  riesitel: string | null;
  termin: string | null;
  trello: string | null;
  zdroj: { typ: "hovor" | "email"; id: string; popis: string } | null;
};

export type PolozkaHovor = {
  typ: "hovor";
  id: string;
  datum: string;
  cas: string;
  tema: string | null;
  odseky: Odsek[];
  dlzka: string;
  zmeskany: boolean;
  ktoVolal: string;
  poradcovia: string[];
  konferencia: boolean;
  aiStav: string;
  ulohy: Uloha[];
};

export type PolozkaEmail = {
  typ: "email";
  id: string;
  datum: string;
  cas: string;
  predmet: string;
  od: string;
  text: string;
  poradcovia: string[];
  ulohy: Uloha[];
};

export type PolozkaUloha = Uloha & { typ: "uloha"; cas: string };

export type PolozkaSpravy = {
  typ: "spravy";
  id: string;
  datum: string;
  cas: string;
  pocet: number;
  odKlienta: number;
  odPoradcov: number;
  subory: number;
  poradcovia: string[];
};

export type Polozka = PolozkaHovor | PolozkaEmail | PolozkaUloha | PolozkaSpravy;

export type Den = { kluc: string; nadpis: string; polozky: Polozka[] };

export type PoradcaSuhrn = {
  meno: string;
  hovory: number;
  casNaHovoroch: string;
  spravy: number;
  emaily: number;
  posledny: string;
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
  };
  poradcovia: PoradcaSuhrn[];
  dni: Den[];
  ulohy: Uloha[];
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

function rozdelUlohu(k: RawKomunikacia, dnes: Date): Uloha & { zdrojTyp: string | null; zdrojPredmet: string | null } {
  const trello = /href="(https:\/\/trello\.com\/[^"]+)"/.exec(k.obsah)?.[1] ?? null;
  let riesitel: string | null = null;
  let termin: string | null = null;
  let zdrojTyp: string | null = null;
  let zdrojPredmet: string | null = null;
  for (const riadok of htmlNaText(k.obsah).split("\n")) {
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
  const terminDate = termin ? naDate(termin) : null;
  return {
    id: k.id,
    datum: k.datum ?? "",
    kedy: kedy(k.datum, dnes),
    nazov: k.predmet.replace(/^Úloha:\s*/, ""),
    riesitel: riesitel && !/^na rozdelenie$/i.test(riesitel) ? riesitel : null,
    termin: terminDate ? datumKratko(termin) : null,
    trello,
    zdroj: null,
    zdrojTyp,
    zdrojPredmet,
  };
}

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
  const statPoradcu = new Map<string, { hovory: number; cas: number; spravy: number; emaily: number; posledny: string }>();
  const zapisPoradcu = (id: string, datum: string | null, co: "hovory" | "spravy" | "emaily", cas = 0) => {
    if (!id) return;
    const s = statPoradcu.get(id) ?? { hovory: 0, cas: 0, spravy: 0, emaily: 0, posledny: "" };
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
    hovory.set(h.id, {
      typ: "hovor",
      id: h.id,
      datum: h.zaciatok,
      cas: cas(h.zaciatok),
      tema,
      odseky,
      dlzka: dlzka(h.trvanie_s),
      zmeskany: h.trvanie_s <= 0,
      ktoVolal: h.kto_volal === "Klient" ? "Volal klient" : h.kto_volal === "Poradca" ? "Volal poradca" : "",
      poradcovia: poradcovia.map(menoPoradcu),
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
      emaily.set(k.id, {
        typ: "email",
        id: k.id,
        datum: k.datum,
        cas: cas(k.datum),
        predmet: k.predmet || "(bez predmetu)",
        od: !k.odosielatel || k.odosielatel.toLowerCase() === klientEmail ? raw.klient.meno : k.odosielatel,
        text: htmlNaText(k.obsah),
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
      u.zdroj = { typ: "hovor", id: hovor.id, popis: `z hovoru ${datumKratko(hovor.datum)}` };
      hovor.ulohy.push(u);
    } else if (email) {
      u.zdroj = { typ: "email", id: email.id, popis: `z e-mailu „${email.predmet}“` };
      email.ulohy.push(u);
    } else {
      samostatne.push({ ...u, typ: "uloha", cas: cas(u.datum) });
    }
    ulohy.push(u);
  }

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
      id: `spravy-${den}`,
      datum: s.datum,
      cas: "",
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
    cas: cas(p.datum),
    poradcovia: [..._poradcovia].map(menoPoradcu),
  }));

  // Časová os po dňoch, najnovšie hore
  const polozky: Polozka[] = [...hovory.values(), ...emaily.values(), ...samostatne, ...spravy].sort((a, b) =>
    b.datum.localeCompare(a.datum),
  );
  const dni: Den[] = [];
  for (const p of polozky) {
    const kluc = p.datum.slice(0, 10);
    const posledny = dni[dni.length - 1];
    if (posledny?.kluc === kluc) posledny.polozky.push(p);
    else dni.push({ kluc, nadpis: nadpisDna(p.datum, dnes), polozky: [p] });
  }

  const vsetkyHovory = [...hovory.values()];
  const casSpolu = raw.hovory.reduce((s, h) => s + (h.trvanie_s || 0), 0);
  const uskutocnene = vsetkyHovory.filter((h) => !h.zmeskany).length;
  const datumy = polozky.map((p) => p.datum).filter(Boolean);

  const poradcovia: PoradcaSuhrn[] = [...new Set([...raw.klient.poradcovia, ...statPoradcu.keys()])]
    .map((id) => {
      const s = statPoradcu.get(id) ?? { hovory: 0, cas: 0, spravy: 0, emaily: 0, posledny: "" };
      return {
        meno: menoPoradcu(id),
        hovory: s.hovory,
        casNaHovoroch: dlzka(s.cas),
        spravy: s.spravy,
        emaily: s.emaily,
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
      poslednyKontakt: datumy.length ? kedy(datumy[0], dnes) : "zatiaľ žiadny",
      prvyKontakt: datumy.length ? datumKratko(datumy[datumy.length - 1]) : "",
    },
    poradcovia,
    dni,
    ulohy: ulohy.sort((a, b) => b.datum.localeCompare(a.datum)),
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
  posledne: { typ: string; klient: string; klient_meno: string; datum: string | null; text: string; trvanie_s?: number; pocet?: number }[];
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

export type Aktivita = { typ: string; klientId: string; klient: string; kedy: string; text: string };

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
    posledne: raw.posledne.map((a) => ({
      typ: a.typ,
      klientId: a.klient,
      klient: a.klient_meno,
      kedy: kedy(a.datum, dnes),
      text:
        a.typ === "hovor"
          ? (a.trvanie_s ?? 0) > 0
            ? `Hovor, ${dlzka(a.trvanie_s ?? 0)}`
            : "Zmeškaný hovor"
          : a.typ === "spravy"
            ? `${a.pocet} ${a.pocet === 1 ? "správa" : (a.pocet ?? 0) <= 4 ? "správy" : "správ"} v chate`
            : a.text.replace(/^Úloha:\s*/, ""),
    })),
  };
}
