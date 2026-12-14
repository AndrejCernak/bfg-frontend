/** Na hľadanie bez ohľadu na diakritiku a veľkosť písmen. */
export function normalizuj(s: string): string {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Prvá veta textu (na krátky náhľad v zozname). */
export function prvaVeta(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  const m = /^(.{20,}?[.!?])(\s|$)/.exec(t);
  const veta = m ? m[1] : t;
  return veta.length > max ? `${veta.slice(0, max - 1).trimEnd()}…` : veta;
}
