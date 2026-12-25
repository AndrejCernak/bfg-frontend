import { volajFrappe } from "@/lib/frappe";
import { ROZSAH, jsonBezCache, s256, sha256hex } from "@/lib/oauth";

type Tokeny = { ok: boolean; token?: string; obnova?: string; platnost_s?: number };

const chyba = (error: string, status = 400) => jsonBezCache({ error }, { status });

/** Výmena jednorazového kódu za token a jeho obnovenie. */
export async function POST(request: Request) {
  const f = await request.formData().catch(() => null);
  if (!f) return chyba("invalid_request");
  const p = (k: string) => String(f.get(k) ?? "");

  let data: Record<string, string>;
  let token: string | undefined;
  if (p("grant_type") === "authorization_code") {
    if (!p("code") || !p("code_verifier") || !p("redirect_uri") || !p("client_id")) return chyba("invalid_request");
    data = {
      akcia: "vymen",
      kod_hash: sha256hex(p("code")),
      vyzva: s256(p("code_verifier")),
      presmerovanie: p("redirect_uri"),
      aplikacia_id: p("client_id"),
    };
  } else if (p("grant_type") === "refresh_token") {
    if (!p("refresh_token") || !p("client_id")) return chyba("invalid_request");
    data = { akcia: "obnov", aplikacia_id: p("client_id") };
    token = p("refresh_token");
  } else return chyba("unsupported_grant_type");

  const o = await volajFrappe<Tokeny>("web_prihlasenie", data, { token });
  if (!o.ok) return chyba("temporarily_unavailable", 503);
  if (!o.data.ok || !o.data.token) return chyba("invalid_grant");
  return jsonBezCache({
    access_token: o.data.token,
    token_type: "Bearer",
    expires_in: o.data.platnost_s,
    refresh_token: o.data.obnova,
    scope: ROZSAH,
  });
}
