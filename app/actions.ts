"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SESSION_COOKIE, frappeLogin, frappeLogout } from "@/lib/frappe";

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
