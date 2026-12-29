import type { NextRequest } from "next/server";

import { ulozRelaciu, volajFrappe } from "@/lib/frappe";

/** Sem otvorí web mobilná appka: s jednorazovým kódom, takže poradca nemusí písať heslo. */
export async function GET(request: NextRequest) {
  const kod = request.nextUrl.searchParams.get("kod") ?? "";
  const o = await volajFrappe<{ ok: boolean; token?: string }>("web_prihlasenie", { akcia: "appka_vymen", kod });
  const token = o.ok && o.data.ok ? o.data.token : undefined;
  if (token) await ulozRelaciu(token);
  return new Response(null, {
    status: 303,
    headers: { Location: token ? "/" : "/prihlasenie?odkaz=neplati", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
