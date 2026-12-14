// Adresy stránok (rovnaké na serveri aj v prehliadači).
export const hrefKlient = (klient: string) => `/klient/${encodeURIComponent(klient)}`;
export const hrefHovor = (klient: string, hovor: string) => `${hrefKlient(klient)}/hovor/${encodeURIComponent(hovor)}`;
export const hrefEmail = (klient: string, email: string) => `${hrefKlient(klient)}/email/${encodeURIComponent(email)}`;

/** Parameter z adresy (Next ho niekedy odovzdá ešte zakódovaný). */
export function dekoduj(id: string): string {
  try {
    return id.includes("%") ? decodeURIComponent(id) : id;
  } catch {
    return id;
  }
}
