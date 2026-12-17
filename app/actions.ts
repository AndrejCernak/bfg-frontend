"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SESSION_COOKIE, frappeLogin, frappeLogout, frappePost } from "@/lib/frappe";
import { naMinuty } from "@/lib/trvanie";

export type StavPrihlasenia = { chyba: string | null; email: string };

export async function prihlasit(_stav: StavPrihlasenia, formData: FormData): Promise<StavPrihlasenia> {
  const email = String(formData.get("email") ?? "").trim();
  const heslo = String(formData.get("heslo") ?? "");
  if (!email || !heslo) return { chyba: "Vyplňte, prosím, e-mail aj heslo.", email };

  const vysledok = await frappeLogin(email, heslo);
  if (!vysledok.ok) return { chyba: vysledok.chyba, email };

  (await cookies()).set(SESSION_COOKIE, vysledok.sid, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/");
}

export async function odhlasit(): Promise<void> {
  const store = await cookies();
  const sid = store.get(SESSION_COOKIE)?.value;
  if (sid) await frappeLogout(sid);
  store.delete(SESSION_COOKIE);
  redirect("/prihlasenie");
}

// ---------- Výkazy času ----------

export type StavZapisu = { ok: boolean; chyba: string | null; pocet: number };

/**
 * Zapíše čas na klienta (a voliteľne na úlohu, e-mail alebo hovor). Poradca za seba,
 * vedenie za poradcu z poľa „poradca“ (Frappe overí, či smie).
 */
export async function zapisatCas(stav: StavZapisu, formData: FormData): Promise<StavZapisu> {
  const chyba = (text: string): StavZapisu => ({ ok: false, chyba: text, pocet: stav.pocet });
  const klient = String(formData.get("klient") ?? "").trim();
  if (!klient) return chyba("Vyberte klienta.");
  const minuty = naMinuty(String(formData.get("trvanie") ?? ""));
  if (!minuty || minuty < 1) return chyba("Zadajte čas, napríklad 0:30, 45 min alebo 1,5 h.");
  if (minuty > 720) return chyba("Naraz sa dá zapísať najviac 12 hodín.");

  const data: Record<string, unknown> = {
    akcia: "zapis",
    klient,
    minuty,
    datum: String(formData.get("datum") ?? ""),
    popis: String(formData.get("popis") ?? "").trim(),
  };
  const poradca = String(formData.get("poradca") ?? "").trim();
  if (formData.has("poradca") && !poradca) return chyba("Vyberte poradcu, za ktorého čas zapisujete.");
  if (poradca) data.poradca = poradca;
  const ciel = String(formData.get("ciel") ?? "");
  const i = ciel.indexOf(":");
  const typ = i > 0 ? ciel.slice(0, i) : "";
  if (["uloha", "email", "hovor"].includes(typ) && ciel.slice(i + 1)) data[typ] = ciel.slice(i + 1);

  const vysledok = await frappePost<{ id: string }>("prehlad_vykazy", data);
  if (!vysledok.ok) return chyba(vysledok.chyba);
  refresh();
  return { ok: true, chyba: null, pocet: stav.pocet + 1 };
}

export async function zmazatCas(id: string): Promise<{ chyba: string | null }> {
  const vysledok = await frappePost<{ zmazane: string }>("prehlad_vykazy", { akcia: "zmaz", id });
  if (!vysledok.ok) return { chyba: vysledok.chyba };
  refresh();
  return { chyba: null };
}
