import { cookies } from "next/headers";

import { SESSION_COOKIE, odhlasFrappe } from "@/lib/frappe";

/**
 * Odhlásenie obyčajným formulárom, nie server akciou: prehliadač tak načíta stránku nanovo
 * a v pamäti nezostane nič z predošlých obrazoviek.
 */
export async function POST(request: Request) {
  const odkial = request.headers.get("sec-fetch-site");
  if (!odkial || odkial === "same-origin") {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token) await odhlasFrappe(token);
    store.delete(SESSION_COOKIE);
  }
  return new Response(null, { status: 303, headers: { Location: "/prihlasenie", "Cache-Control": "no-store" } });
}
