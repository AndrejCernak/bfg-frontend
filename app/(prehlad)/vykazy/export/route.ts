import type { NextRequest } from "next/server";

import { suborTabulky } from "@/lib/export";
import { nacitajVykazy } from "@/lib/vykazy";

const DRUH = { uloha: "Úloha", email: "E-mail", hovor: "Hovor" } as const;

/** Výkaz za mesiac (rovnaké filtre ako na stránke) ako Excel alebo CSV. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const v = await nacitajVykazy({ mesiac: q.get("mesiac") ?? undefined, poradca: q.get("poradca") ?? undefined, klient: q.get("klient") ?? undefined });
  const riadky = [...v.riadky]
    .sort((a, b) => a.poradie.localeCompare(b.poradie))
    .map((r) => ({
      datum: r.datum,
      poradca: r.poradca,
      klient: r.klient,
      druh: r.automaticky ? "Hovor (rátaný sám)" : r.typ ? DRUH[r.typ] : "Práca",
      naCom: r.typ ? r.nazov : "",
      popis: r.automaticky ? "" : r.popis || (r.typ ? "" : r.nazov),
      minuty: r.minuty,
      hodiny: Math.round((r.minuty / 60) * 100) / 100,
    }));
  const minuty = riadky.reduce((s, r) => s + r.minuty, 0);
  return suborTabulky(
    {
      subor: `vykazy-${v.mesiac.kluc}${v.poradca ? `-${v.poradca}` : ""}`,
      harok: v.mesiac.nazov,
      stlpce: [
        { kluc: "datum", nazov: "Dátum", typ: "datum", sirka: 12 },
        { kluc: "poradca", nazov: "Poradca", typ: "text", sirka: 20 },
        { kluc: "klient", nazov: "Klient", typ: "text" },
        { kluc: "druh", nazov: "Druh", typ: "text", sirka: 18 },
        { kluc: "naCom", nazov: "Na čom", typ: "text", sirka: 48 },
        { kluc: "popis", nazov: "Čo sa robilo", typ: "text", sirka: 40 },
        { kluc: "minuty", nazov: "Minúty", typ: "cislo", sirka: 10 },
        { kluc: "hodiny", nazov: "Hodiny", typ: "cislo", sirka: 10 },
      ],
      riadky,
      sucty: { minuty, hodiny: Math.round((minuty / 60) * 100) / 100 },
    },
    q.get("format"),
  );
}
