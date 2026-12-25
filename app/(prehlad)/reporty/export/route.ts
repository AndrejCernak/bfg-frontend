import type { NextRequest } from "next/server";

import { suborTabulky } from "@/lib/export";
import { nacitajReport } from "@/lib/report";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const p = (k: string) => q.get(k) ?? undefined;
  const r = await nacitajReport({ od: p("od"), do: p("do"), rozpis: p("rozpis"), poradca: p("poradca"), osoba: p("osoba") });
  return suborTabulky(
    { subor: `report-${r.nazov.toLowerCase()}-${r.od}-${r.do}`, harok: r.nazov, stlpce: r.stlpce, riadky: r.riadky, sucty: Object.keys(r.sucty).length ? r.sucty : undefined },
    q.get("format"),
  );
}
