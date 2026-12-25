import "server-only";

import { createHash, randomBytes } from "node:crypto";

// Prihlásenie Claude do prehľadu (OAuth 2.1 s PKCE). Kódy a tokeny vydáva a overuje Frappe
// (server skript web_prihlasenie), tu je len ich podoba pre Claude.
// Požiadavky Claude: https://claude.com/docs/connectors/building/authentication

export const ROZSAH = "prehlad";

type Aplikacia = { nazov: string; vratne: string[]; lokalna: boolean };

/**
 * Pripojiť sa smie len Claude. Claude sa preukazuje adresou svojho verejného dokumentu (Client ID Metadata Document),
 * v ktorom sú aj povolené návratové adresy. Sú tu napevno, takže server nemusí nič sťahovať z cudzích adries.
 */
const APLIKACIE: Record<string, Aplikacia> = {
  "https://claude.ai/oauth/mcp-oauth-client-metadata": {
    nazov: "Claude",
    vratne: ["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"],
    lokalna: false,
  },
  "https://claude.ai/oauth/claude-code-client-metadata": {
    nazov: "Claude Code",
    vratne: ["http://localhost/callback", "http://127.0.0.1/callback"],
    lokalna: true,
  },
};

/** Adresa webu, ako ju vidí volajúci (za proxy Vercelu aj lokálne). */
export function adresaWebu(h: Headers): string {
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const lokalne = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return `${lokalne ? "http" : "https"}://${host}`;
}

export const sha256hex = (s: string) => createHash("sha256").update(s).digest("hex");
export const s256 = (s: string) => createHash("sha256").update(s).digest("base64url");
export const novyKod = () => randomBytes(32).toString("base64url");

/** Povolená návratová adresa. Claude Code počúva na náhodnom porte, preto sa pri localhoste port neporovnáva. */
function jeVratna(a: Aplikacia, adresa: string): boolean {
  if (!a.lokalna) return a.vratne.includes(adresa);
  try {
    const u = new URL(adresa);
    if (u.search || u.hash || u.username || u.password) return false;
    u.port = "";
    return a.vratne.includes(u.href);
  } catch {
    return false;
  }
}

export type Ziadost = {
  aplikacia: string;
  aplikaciaId: string;
  presmerovanie: string;
  /** Kam sa prihlásený vráti, na zobrazenie. */
  host: string;
  lokalna: boolean;
  vyzva: string;
  stav: string;
};

/**
 * Skontroluje žiadosť o prístup. Keď nesedí aplikácia alebo návratová adresa, chyba sa ukáže na stránke
 * a nikam sa nepresmeruje.
 */
export function overZiadost(q: Record<string, string | undefined>, web: string): { ziadost: Ziadost } | { chyba: string } {
  const a = APLIKACIE[q.client_id ?? ""];
  if (!a) return { chyba: "Pripojiť sa dá len aplikácia Claude." };
  if (!q.redirect_uri || !jeVratna(a, q.redirect_uri)) return { chyba: "Návratová adresa nepatrí aplikácii Claude." };
  if (q.response_type !== "code") return { chyba: "Nepodporovaný spôsob prihlásenia." };
  if (q.code_challenge_method !== "S256" || !/^[\w-]{43}$/.test(q.code_challenge ?? "")) return { chyba: "V žiadosti chýba bezpečnostný kód (PKCE)." };
  if (q.resource && q.resource.replace(/\/$/, "") !== `${web}/mcp`) return { chyba: "Žiadosť je určená inému serveru." };
  return {
    ziadost: {
      aplikacia: a.nazov,
      aplikaciaId: q.client_id!,
      presmerovanie: q.redirect_uri,
      host: new URL(q.redirect_uri).host,
      lokalna: a.lokalna,
      vyzva: q.code_challenge!,
      stav: q.state ?? "",
    },
  };
}

/** Návrat do Claude s kódom alebo chybou. `iss` podľa RFC 9207. */
export function navratovaAdresa(z: Ziadost, web: string, p: Record<string, string>): string {
  const u = new URL(z.presmerovanie);
  for (const [k, v] of Object.entries(p)) u.searchParams.set(k, v);
  if (z.stav) u.searchParams.set("state", z.stav);
  u.searchParams.set("iss", web);
  return u.href;
}

export const jsonBezCache = (telo: unknown, init: ResponseInit = {}) =>
  Response.json(telo, { ...init, headers: { "Cache-Control": "no-store", ...init.headers } });
