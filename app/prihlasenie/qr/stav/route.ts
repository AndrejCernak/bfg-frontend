import { cookies } from "next/headers";

import { ulozRelaciu, volajFrappe } from "@/lib/frappe";
import { QR_COOKIE, type StavQr } from "../spolocne";

const odpoved = (stav: StavQr) => Response.json({ stav }, { headers: { "Cache-Control": "no-store" } });

/** Pýta sa naň stránka s QR kódom: potvrdil ho už poradca v appke? */
export async function POST() {
  const store = await cookies();
  const tajomstvo = store.get(QR_COOKIE)?.value;
  if (!tajomstvo) return odpoved("vyprsalo");
  const o = await volajFrappe<{ ok: boolean; stav?: StavQr; token?: string }>("web_prihlasenie", { akcia: "qr_stav", tajomstvo });
  if (!o.ok) return odpoved("caka"); // výpadok spojenia, stránka to skúsi znova
  if (o.data.ok && o.data.token) {
    await ulozRelaciu(o.data.token);
    store.delete({ name: QR_COOKIE, path: "/prihlasenie" });
    return odpoved("prihlaseny");
  }
  return odpoved(o.data.stav === "caka" ? "caka" : "vyprsalo");
}
