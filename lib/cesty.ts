// Adresy stránok (rovnaké na serveri aj v prehliadači).
export const hrefKlient = (klient: string) => `/klient/${encodeURIComponent(klient)}`;
export const hrefHovor = (klient: string, hovor: string) => `${hrefKlient(klient)}/hovor/${encodeURIComponent(hovor)}`;
/** Hovor medzi poradcami, ktorý nepatrí žiadnemu klientovi. */
export const hrefInternyHovor = (hovor: string) => `/hovor/${encodeURIComponent(hovor)}`;
export const hrefEmail = (email: string) => `/email/${encodeURIComponent(email)}`;
/** Zvuk poznámky, ktorú poradca nadiktoval po hovore. */
export const hrefNahravka = (diktat: string) => `/nahravka/${encodeURIComponent(diktat)}`;
export const hrefUloha = (uloha: string) => `/ulohy?uloha=${encodeURIComponent(uloha)}`;

/** Parameter z adresy (Next ho niekedy odovzdá ešte zakódovaný). */
export function dekoduj(id: string): string {
  try {
    return id.includes("%") ? decodeURIComponent(id) : id;
  } catch {
    return id;
  }
}
