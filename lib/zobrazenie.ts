import type { UlohaZobrazenie } from "@/components/zoznam-uloh";
import { hrefEmail, hrefHovor } from "./cesty";
import type { Uloha } from "./klient";
import { trvanie } from "./trvanie";

/** Úloha klienta v tvare pre zoznam úloh (so živým odkazom na zdroj). */
export function naUlohu(u: Uloha, klientId: string): UlohaZobrazenie {
  return {
    id: u.id,
    klientId,
    zapisane: u.minuty ? trvanie(u.minuty) : null,
    nazov: u.nazov,
    den: u.kedy,
    riesitel: u.riesitel,
    termin: u.termin,
    trello: u.trello,
    zdroj: u.zdroj
      ? {
          popis: u.zdroj.popis,
          href: u.zdroj.typ === "hovor" ? hrefHovor(klientId, u.zdroj.id) : hrefEmail(klientId, u.zdroj.id),
        }
      : null,
  };
}
