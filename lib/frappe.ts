import "server-only";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

// Frappe je backend: prihlásenie a všetky údaje idú cez jeho API.
// Prehliadač nikdy nevolá Frappe priamo, len tento server (Next.js na Verceli).

export const SESSION_COOKIE = "bp_sid";

export function frappeUrl(): string {
  const url = process.env.FRAPPE_URL;
  if (!url) throw new Error("Chýba premenná prostredia FRAPPE_URL.");
  return url.replace(/\/+$/, "");
}

/** Číta údaje z Frappe API v mene prihláseného používateľa. */
export async function frappeGet<T>(method: string, params: Record<string, string> = {}): Promise<T> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!sid) redirect("/prihlasenie");

  const url = new URL(`${frappeUrl()}/api/method/${method}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url, {
    headers: { Cookie: `sid=${sid}`, Accept: "application/json" },
    cache: "no-store",
  });

  // Vypršané prihlásenie vo Frappe alebo účet bez prístupu → späť na prihlásenie.
  if (res.status === 401 || res.status === 403) redirect("/prihlasenie?vyprsalo=1");
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`Frappe ${method}: HTTP ${res.status}`);

  const json = (await res.json()) as { message: T };
  return json.message;
}

type LoginVysledok = { ok: true; sid: string; meno: string } | { ok: false; chyba: string };

/** Overí e-mail a heslo vo Frappe a vráti jeho reláciu (sid). */
export async function frappeLogin(email: string, heslo: string): Promise<LoginVysledok> {
  let res: Response;
  try {
    res = await fetch(`${frappeUrl()}/api/method/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ usr: email, pwd: heslo }),
      cache: "no-store",
    });
  } catch {
    return { ok: false, chyba: "Server sa nepodarilo kontaktovať. Skúste to o chvíľu znova." };
  }

  if (res.status === 429) {
    return { ok: false, chyba: "Príliš veľa pokusov. Počkajte, prosím, pár minút a skúste to znova." };
  }
  if (!res.ok) return { ok: false, chyba: "Nesprávny e-mail alebo heslo." };

  const sid = res.headers
    .getSetCookie()
    .map((c) => /^sid=([^;]*)/.exec(c)?.[1])
    .find((v) => v && v !== "Guest");
  if (!sid) return { ok: false, chyba: "Prihlásenie sa nepodarilo. Skúste to znova." };

  const json = (await res.json().catch(() => ({}))) as { full_name?: string };

  // Má účet prístup k prehľadu klientov (rola „Prehľad klientov“)?
  const test = await fetch(`${frappeUrl()}/api/method/prehlad_klienti`, {
    headers: { Cookie: `sid=${sid}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (!test.ok) {
    await frappeLogout(sid);
    return { ok: false, chyba: "Tento účet nemá prístup k prehľadu klientov." };
  }

  return { ok: true, sid, meno: json.full_name ?? email };
}

export async function frappeLogout(sid: string): Promise<void> {
  await fetch(`${frappeUrl()}/api/method/logout`, {
    method: "POST",
    headers: { Cookie: `sid=${sid}`, Accept: "application/json" },
    cache: "no-store",
  }).catch(() => undefined);
}

type PostVysledok<T> = { ok: true; data: T } | { ok: false; chyba: string };

/** Chybová hláška z odpovede Frappe (frappe.throw → _server_messages). */
function chybaZFrappe(json: Record<string, unknown>): string | null {
  try {
    const spravy = JSON.parse(String(json._server_messages ?? "[]")) as string[];
    for (const s of spravy) {
      const m = (JSON.parse(s) as { message?: string }).message;
      if (m) return m.replace(/<[^>]+>/g, "").trim();
    }
  } catch {
    // ignorujeme, nižšie je všeobecná hláška
  }
  return null;
}

/** Zapisuje do Frappe (POST) v mene prihláseného používateľa. Chybu vráti ako text pre používateľa. */
export async function frappePost<T>(method: string, data: Record<string, unknown>): Promise<PostVysledok<T>> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!sid) redirect("/prihlasenie");

  let res: Response;
  try {
    res = await fetch(`${frappeUrl()}/api/method/${method}`, {
      method: "POST",
      headers: { Cookie: `sid=${sid}`, Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
    });
  } catch {
    return { ok: false, chyba: "Server sa nepodarilo kontaktovať. Skúste to o chvíľu znova." };
  }
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok) return { ok: true, data: json.message as T };
  if (res.status === 401) redirect("/prihlasenie?vyprsalo=1");
  return { ok: false, chyba: chybaZFrappe(json) ?? "Uloženie sa nepodarilo. Skúste to znova." };
}
