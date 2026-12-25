"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { zapis } from "@/lib/frappe";
import { adresaWebu, navratovaAdresa, novyKod, overZiadost, sha256hex } from "@/lib/oauth";

/** Rozhodnutie prihláseného. Žiadosť sa overuje znova, formulár mohol prísť upravený. */
export async function rozhodnut(ziadost: Record<string, string>, _stav: string, f: FormData): Promise<string> {
  const web = adresaWebu(await headers());
  const v = overZiadost(ziadost, web);
  if ("chyba" in v) return v.chyba;
  const z = v.ziadost;
  if (f.get("volba") !== "povolit") redirect(navratovaAdresa(z, web, { error: "access_denied" }));

  const kod = novyKod();
  const o = await zapis<{ ok: boolean; chyba?: string }>("web_prihlasenie", {
    akcia: "kod",
    kod_hash: sha256hex(kod),
    vyzva: z.vyzva,
    presmerovanie: z.presmerovanie,
    aplikacia: z.aplikacia,
    aplikacia_id: z.aplikaciaId,
  });
  if (!o.ok) return o.chyba;
  if (!o.data.ok) return o.data.chyba ?? "Nepodarilo sa to. Skúste to znova.";
  redirect(navratovaAdresa(z, web, { code: kod }));
}
