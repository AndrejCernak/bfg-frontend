import { cookies } from "next/headers";

import { volajFrappe } from "@/lib/frappe";
import { QR_COOKIE } from "./spolocne";

/** Nový QR kód na prihlásenie. Kód ide na obrazovku, tajomstvo ostane len v tomto prehliadači. */
export async function POST() {
  const o = await volajFrappe<{ ok: boolean; kod: string; tajomstvo: string; plati_s: number; chyba?: string }>("web_prihlasenie", { akcia: "qr_novy" });
  if (!o.ok || !o.data.ok) return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  (await cookies()).set(QR_COOKIE, o.data.tajomstvo, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/prihlasenie",
    maxAge: o.data.plati_s,
  });
  return Response.json({ ok: true, kod: o.data.kod, platiS: o.data.plati_s }, { headers: { "Cache-Control": "no-store" } });
}
