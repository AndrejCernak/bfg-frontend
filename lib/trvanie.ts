// Trvanie práce: zadávanie („1:30“, „1,5 h“, „90 min“, „45“) a zobrazenie („1 h 30 min“).

/** Text zo vstupu na minúty. Samotné číslo sú minúty, desatinné číslo sú hodiny. */
export function naMinuty(vstup: string): number | null {
  const s = vstup.trim().toLowerCase().replace(",", ".").replace(/\s+/g, " ");
  if (!s) return null;
  let m: RegExpExecArray | null;
  if ((m = /^(\d{1,2}):(\d{1,2})$/.exec(s))) return +m[1] * 60 + +m[2];
  if ((m = /^(\d+(?:\.\d+)?) ?h(?:od\S*)?(?: ?(\d+) ?m(?:in\S*)?)?$/.exec(s))) return Math.round(+m[1] * 60 + +(m[2] ?? 0));
  if ((m = /^(\d+) ?m(?:in\S*)?$/.exec(s))) return +m[1];
  if ((m = /^(\d+\.\d+)$/.exec(s))) return Math.round(+m[1] * 60);
  if ((m = /^(\d+)$/.exec(s))) return +m[1];
  return null;
}

/** „45 min“, „1 h“, „1 h 30 min“. */
export function trvanie(minuty: number): string {
  const m = Math.max(0, Math.round(minuty));
  const h = Math.floor(m / 60);
  const zvysok = m % 60;
  if (h === 0) return `${zvysok} min`;
  return zvysok ? `${h} h ${zvysok} min` : `${h} h`;
}

/** Čas hovoru v sekundách na minúty pre výkaz (aspoň 1 minúta). */
export function minutyHovoru(sekundy: number): number {
  return sekundy > 0 ? Math.max(1, Math.round(sekundy / 60)) : 0;
}

/** Sekundy ako „2:01:58“ (do súborov a pre Claude). */
export const hms = (s: number) =>
  `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(Math.round(s % 60)).padStart(2, "0")}`;
