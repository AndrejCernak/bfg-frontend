import type { NextRequest } from "next/server";

import { nacitajVykazy } from "@/lib/vykazy";

// Výkaz za mesiac ako CSV pre Excel (slovenský Excel: oddeľovač „;“, desatinná čiarka, BOM kvôli diakritike).

const DRUH = { uloha: "Úloha", email: "E-mail", hovor: "Hovor" } as const;

const bunka = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const v = await nacitajVykazy({
    mesiac: q.get("mesiac") ?? undefined,
    poradca: q.get("poradca") ?? undefined,
    klient: q.get("klient") ?? undefined,
  });

  const riadky = [...v.riadky]
    .sort((a, b) => a.poradie.localeCompare(b.poradie))
    .map((r) => {
      const [rok, mes, den] = r.datum.split("-");
      return [
        `${den}.${mes}.${rok}`,
        r.poradca,
        r.klient,
        r.automaticky ? "Hovor (rátaný sám)" : r.typ ? DRUH[r.typ] : "Práca",
        r.typ ? r.nazov : "",
        r.automaticky ? "" : r.popis || (r.typ ? "" : r.nazov),
        r.minuty,
        (r.minuty / 60).toFixed(2).replace(".", ","),
      ];
    });

  const csv = [["Dátum", "Poradca", "Klient", "Druh", "Na čom", "Čo sa robilo", "Minúty", "Hodiny"], ...riadky]
    .map((r) => r.map(bunka).join(";"))
    .join("\r\n");

  const meno = v.poradca ? `-${v.poradca.normalize("NFD").replace(/[^\w-]+/g, "-")}` : "";
  return new Response(`﻿${csv}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vykazy-${v.mesiac.kluc}${meno}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
