import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

// Frappe je backend: prihlásenie a všetky údaje idú cez jeho API (server skripty web_*).
// Prehliadač nikdy nevolá Frappe priamo, len tento server (Next.js na Verceli).

export const SESSION_COOKIE = "bp_token";

export function frappeUrl(): string {
  const url = process.env.FRAPPE_URL;
  if (!url) throw new Error("Chýba premenná prostredia FRAPPE_URL.");
  return url.replace(/\/+$/, "");
}

const NEDOSTUPNE = "Server sa nepodarilo kontaktovať. Skúste to o chvíľu znova.";

export type Odpoved<T> = { ok: true; data: T } | { ok: false; status: number; chyba: string };

/** Chybová hláška z odpovede Frappe (frappe.throw → _server_messages). */
function chybaZFrappe(json: Record<string, unknown>): string | null {
  try {
    const spravy = JSON.parse(String(json._server_messages ?? "[]")) as string[];
    for (const s of spravy) {
      const m = (JSON.parse(s) as { message?: string }).message;
      if (m) return m.replace(/<[^>]+>/g, "").trim();
    }
  } catch {
    // ignorujeme, volajúci má všeobecnú hlášku
  }
  return null;
}

/** Jedno volanie server skriptu vo Frappe. Token je v tele požiadavky (skripty hlavičky nevidia). */
export async function volajFrappe<T>(
  metoda: string,
  data: Record<string, unknown> = {},
  { token, sid }: { token?: string; sid?: string } = {},
): Promise<Odpoved<T>> {
  let res: Response;
  try {
    res = await fetch(`${frappeUrl()}/api/method/${metoda}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(sid ? { Cookie: `sid=${sid}` } : {}),
      },
      body: JSON.stringify(token ? { ...data, prehlad_token: token } : data),
      cache: "no-store",
    });
  } catch {
    return { ok: false, status: 0, chyba: NEDOSTUPNE };
  }
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok) return { ok: true, data: json.message as T };
  return { ok: false, status: res.status, chyba: chybaZFrappe(json) ?? "Nepodarilo sa to. Skúste to znova." };
}

/** Token pre volania mimo webu (rozhranie pre Claude). Rovnaké funkcie na načítanie potom fungujú aj tam. */
const cudziToken = new AsyncLocalStorage<string>();
export const sTokenom = <T>(token: string, fn: () => T): T => cudziToken.run(token, fn);

/** Chyba s textom pre používateľa, keď sa nedá presmerovať na stránku. */
export class ChybaFrappe extends Error {}

async function tokenZCookie(): Promise<string> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/prihlasenie");
  return token;
}

/** Načíta údaje pre stránku v mene prihláseného. Vypršané prihlásenie vráti na prihlasovaciu stránku (a potom na `kam`). */
export async function nacitaj<T>(metoda: string, data: Record<string, unknown> = {}, kam?: string): Promise<T> {
  const cudzi = cudziToken.getStore();
  const o = await volajFrappe<T>(metoda, data, { token: cudzi ?? (await tokenZCookie()) });
  if (o.ok) return o.data;
  if (cudzi) throw new ChybaFrappe(o.chyba);
  if (o.status === 401) redirect(`/prihlasenie?vyprsalo=1${kam ? `&kam=${encodeURIComponent(kam)}` : ""}`);
  if (o.status === 404) notFound();
  throw new Error(`Frappe ${metoda}: HTTP ${o.status} ${o.chyba}`);
}

/** Súbor z Frappe (nie JSON) v mene prihláseného. */
export async function stiahni(metoda: string, data: Record<string, unknown>): Promise<Uint8Array<ArrayBuffer> | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${frappeUrl()}/api/method/${metoda}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, prehlad_token: token }),
      cache: "no-store",
    });
    return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/** Zmena údajov v mene prihláseného. Chybu vráti ako text pre používateľa. */
export async function zapis<T>(metoda: string, data: Record<string, unknown>): Promise<Odpoved<T>> {
  const cudzi = cudziToken.getStore();
  const o = await volajFrappe<T>(metoda, data, { token: cudzi ?? (await tokenZCookie()) });
  if (!cudzi && !o.ok && o.status === 401) redirect("/prihlasenie?vyprsalo=1");
  return o;
}

// ---------- Prihlásenie ----------

/** Zapamätá prihlásenie v prehliadači. */
export async function ulozRelaciu(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

type Prihlasenie = { ok: boolean; token?: string; meno?: string; chyba?: string; cez_frappe?: boolean };

/**
 * Poradca sa prihlasuje rovnakým e-mailom a heslom ako v mobilnej appke. Vedenie, ktoré v appke nie je,
 * používateľským účtom vo Frappe (rola „Prehľad klientov“).
 */
export async function prihlasFrappe(email: string, heslo: string): Promise<{ token: string } | { chyba: string }> {
  const o = await volajFrappe<Prihlasenie>("web_prihlasenie", { akcia: "prihlas", email, heslo });
  if (!o.ok) return { chyba: o.status === 429 ? "Príliš veľa pokusov. Počkajte, prosím, pár minút." : NEDOSTUPNE };
  if (o.data.ok && o.data.token) return { token: o.data.token };
  if (!o.data.cez_frappe) return { chyba: o.data.chyba ?? "Nesprávny e-mail alebo heslo." };

  let res: Response;
  try {
    res = await fetch(`${frappeUrl()}/api/method/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ usr: email, pwd: heslo }),
      cache: "no-store",
    });
  } catch {
    return { chyba: NEDOSTUPNE };
  }
  if (res.status === 429) return { chyba: "Príliš veľa pokusov. Počkajte, prosím, pár minút a skúste to znova." };
  if (!res.ok) return { chyba: "Nesprávny e-mail alebo heslo." };
  const sid = res.headers
    .getSetCookie()
    .map((c) => /^sid=([^;]*)/.exec(c)?.[1])
    .find((v) => v && v !== "Guest");
  if (!sid) return { chyba: "Prihlásenie sa nepodarilo. Skúste to znova." };

  const r = await volajFrappe<Prihlasenie>("web_prihlasenie", { akcia: "relacia" }, { sid });
  await volajFrappe("logout", {}, { sid }); // reláciu Frappe už netreba, ďalej platí náš token
  if (r.ok && r.data.ok && r.data.token) return { token: r.data.token };
  return { chyba: r.ok ? (r.data.chyba ?? "Tento účet nemá prístup do prehľadu.") : r.chyba };
}

export async function odhlasFrappe(token: string): Promise<void> {
  await volajFrappe("web_prihlasenie", { akcia: "odhlas" }, { token });
}
