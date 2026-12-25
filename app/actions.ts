"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { teraz } from "@/lib/datum";
import { SESSION_COOKIE, prihlasFrappe, zapis } from "@/lib/frappe";
import type { UdajeKlienta } from "@/lib/klient";
import { type RawUloha, type StavUlohy, type Uloha, naUlohu } from "@/lib/ulohy";

// Práva a pravidlá (stavy úloh, čí čas sa smie zapísať…) overuje vždy Frappe podľa tokenu prihláseného.

export type StavPrihlasenia = { chyba: string | null; email: string };

/** Kam po prihlásení. Len adresy tohto webu. */
function navrat(kam: FormDataEntryValue | null): string {
  const s = String(kam ?? "");
  return /^\/(?![/\\])/.test(s) ? s : "/";
}

export async function prihlasit(_stav: StavPrihlasenia, formData: FormData): Promise<StavPrihlasenia> {
  const email = String(formData.get("email") ?? "").trim();
  const heslo = String(formData.get("heslo") ?? "");
  if (!email || !heslo) return { chyba: "Vyplňte, prosím, e-mail aj heslo.", email };

  const vysledok = await prihlasFrappe(email, heslo);
  if ("chyba" in vysledok) return { chyba: vysledok.chyba, email };

  (await cookies()).set(SESSION_COOKIE, vysledok.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(navrat(formData.get("kam")));
}

// ---------- Všeobecný výsledok ----------

export type Vysledok<T = null> = { ok: true; data: T } | { ok: false; chyba: string };

/** Zavolá zmenu vo Frappe a pri úspechu obnoví údaje na stránke. */
async function zmena<T>(metoda: string, data: Record<string, unknown>): Promise<Vysledok<T>> {
  const o = await zapis<T>(metoda, data);
  if (!o.ok) return { ok: false, chyba: o.chyba };
  refresh();
  return { ok: true, data: o.data };
}

const t = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

// ---------- Úlohy ----------

export type UdajeUlohy = { nazov?: string; popis?: string; klient?: string; riesitel?: string; termin?: string };

function polia(u: UdajeUlohy): Record<string, string> {
  const out: Record<string, string> = {};
  if (u.nazov !== undefined) out.nazov = t(u.nazov);
  if (u.popis !== undefined) out.popis = t(u.popis, 8000);
  if (u.klient !== undefined) out.klient = t(u.klient);
  if (u.riesitel !== undefined) out.riesitel = t(u.riesitel);
  if (u.termin !== undefined) out.termin = t(u.termin, 10);
  return out;
}

export async function nacitajUlohu(id: string): Promise<Vysledok<Uloha>> {
  const o = await zapis<RawUloha>("web_ulohy", { akcia: "detail", id: t(id) });
  return o.ok ? { ok: true, data: naUlohu(o.data, teraz()) } : { ok: false, chyba: o.chyba };
}

export async function vytvoritUlohu(u: UdajeUlohy & { email?: string; hovor?: string }): Promise<Vysledok<{ id: string }>> {
  return zmena("web_ulohy", { akcia: "vytvor", ...polia(u), email: t(u.email), hovor: t(u.hovor) });
}

export async function upravitUlohu(id: string, u: UdajeUlohy): Promise<Vysledok<{ id: string }>> {
  return zmena("web_ulohy", { akcia: "uprav", id: t(id), ...polia(u) });
}

export async function zmenitStavUlohy(id: string, stav: StavUlohy): Promise<Vysledok<{ id: string }>> {
  return zmena("web_ulohy", { akcia: "stav", id: t(id), stav });
}

// ---------- Výkazy času ----------

export type UdajeCasu = {
  minuty: number;
  datum: string;
  popis: string;
  klient: string;
  /** Na čom sa pracovalo; null = všeobecne na klientovi. */
  ciel: { typ: "uloha" | "email" | "hovor"; id: string } | null;
  /** Za koho (vypĺňa len vedenie). */
  poradca?: string;
  /** Úlohu zároveň dokončiť. */
  hotova?: boolean;
};

export async function zapisatCas(c: UdajeCasu): Promise<Vysledok<{ id: string }>> {
  const minuty = Math.round(Number(c.minuty));
  if (!(minuty >= 1)) return { ok: false, chyba: "Zadajte čas, napríklad 45 min alebo 1:30." };
  if (minuty > 720) return { ok: false, chyba: "Naraz sa dá zapísať najviac 12 hodín." };
  return zmena("web_vykazy", {
    akcia: "zapis",
    minuty,
    datum: t(c.datum, 10),
    popis: t(c.popis, 1000),
    klient: t(c.klient),
    ...(c.ciel && ["uloha", "email", "hovor"].includes(c.ciel.typ) ? { [c.ciel.typ]: t(c.ciel.id) } : {}),
    ...(c.poradca ? { poradca: t(c.poradca) } : {}),
    ...(c.hotova ? { hotova: 1 } : {}),
  });
}

export async function zmazatCas(id: string): Promise<Vysledok<unknown>> {
  return zmena("web_vykazy", { akcia: "zmaz", id: t(id) });
}

type Moznost = { id: string; nazov: string; datum?: string | null };
export type MoznostiKlienta = { ulohy: Moznost[]; emaily: Moznost[]; hovory: Moznost[] };

/** Na čom sa pre klienta dalo pracovať (do okna na zápis času). */
export async function moznostiKlienta(klient: string): Promise<Vysledok<MoznostiKlienta>> {
  const o = await zapis<MoznostiKlienta>("web_vykazy", { akcia: "moznosti", klient: t(klient) });
  return o.ok ? { ok: true, data: o.data } : { ok: false, chyba: o.chyba };
}

// ---------- E-maily ----------

export async function priraditEmail(
  id: string,
  klient: string,
  zapamatat: "" | "adresa" | "domena",
): Promise<Vysledok<{ klient_nazov: string; zaradene: number }>> {
  return zmena("web_email", { akcia: "prirad", id: t(id), klient: t(klient), zapamatat });
}

export async function skrytEmail(id: string, skryt: boolean): Promise<Vysledok<unknown>> {
  return zmena("web_email", { akcia: skryt ? "skry" : "obnov", id: t(id) });
}

// ---------- Klienti a tím ----------

export async function ulozitKlienta(
  k: Pick<UdajeKlienta, "id" | "nazov" | "kontext" | "identifikatory" | "osoby">,
): Promise<Vysledok<{ id: string; zaradene: number; spojene: string[] }>> {
  return zmena("web_firma", {
    akcia: "uloz",
    id: t(k.id),
    nazov: t(k.nazov),
    kontext: t(k.kontext, 4000),
    identifikatory: k.identifikatory.slice(0, 200).map((i) => ({ typ: t(i.typ, 20), hodnota: t(i.hodnota) })),
    osoby: k.osoby.slice(0, 200).map((o) => t(o)),
  });
}

export async function ulozitZodpovednost(poradca: string, zodpovednost: string): Promise<Vysledok<unknown>> {
  return zmena("web_ja", { akcia: "uloz_tim", poradca: t(poradca), zodpovednost: t(zodpovednost, 1000) });
}

export async function odpojitClaude(): Promise<Vysledok<unknown>> {
  return zmena("web_ja", { akcia: "odpoj" });
}
