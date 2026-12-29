import type { NextRequest } from "next/server";

import { dekoduj } from "@/lib/cesty";
import { stiahni } from "@/lib/frappe";

/** Zvuk nadiktovanej poznámky. Safari prehráva len zo servera, ktorý vie poslať aj časť súboru (Range). */
export async function GET(request: NextRequest, { params }: RouteContext<"/nahravka/[id]">) {
  const zvuk = await stiahni("web_nahravka", { id: dekoduj((await params).id) });
  if (!zvuk) return new Response("Nahrávka sa nenašla.", { status: 404 });

  const hlavicky = { "Content-Type": "audio/mp4", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=600" };
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!m || (!m[1] && !m[2])) return new Response(zvuk, { headers: { ...hlavicky, "Content-Length": String(zvuk.length) } });

  const od = m[1] ? Number(m[1]) : Math.max(0, zvuk.length - Number(m[2]));
  const po = m[1] && m[2] ? Math.min(Number(m[2]), zvuk.length - 1) : zvuk.length - 1;
  if (od > po) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${zvuk.length}` } });
  return new Response(zvuk.slice(od, po + 1), {
    status: 206,
    headers: { ...hlavicky, "Content-Range": `bytes ${od}-${po}/${zvuk.length}`, "Content-Length": String(po - od + 1) },
  });
}
