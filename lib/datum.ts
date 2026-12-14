// Frappe posiela čas ako „RRRR-MM-DD HH:MM:SS“ v slovenskom čase (Europe/Bratislava).
// Pracujeme s ním ako s „nástenným“ časom: rozložíme ho na časti a formátujeme
// v UTC, takže výsledok nezávisí od časového pásma servera (Vercel beží v UTC).

const PASMO = "Europe/Bratislava";

export function naDate(s: string | null | undefined): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)));
}

/** Aktuálny slovenský čas ako „nástenný“ Date v UTC. */
export function teraz(): Date {
  const casti = new Intl.DateTimeFormat("en-CA", {
    timeZone: PASMO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const p = (t: string) => casti.find((c) => c.type === t)?.value ?? "00";
  return naDate(`${p("year")}-${p("month")}-${p("day")} ${p("hour")}:${p("minute")}:${p("second")}`)!;
}

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("sk-SK", { timeZone: "UTC", ...o });
const fCas = f({ hour: "numeric", minute: "2-digit" });
const fDen = f({ weekday: "long", day: "numeric", month: "long" });
const fDenRok = f({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fKratko = f({ day: "numeric", month: "numeric", year: "numeric" });
const fKratkoBezRoka = f({ day: "numeric", month: "long" });

const DEN_MS = 86_400_000;
const zaciatokDna = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

export function rozdielDni(d: Date, voci: Date = teraz()): number {
  return Math.round((zaciatokDna(voci) - zaciatokDna(d)) / DEN_MS);
}

export function cas(s: string | null | undefined): string {
  const d = naDate(s);
  return d ? fCas.format(d) : "";
}

/** „Dnes“, „Včera“, „Pondelok 8. decembra“ (s rokom, ak nie je tento rok). */
export function nadpisDna(s: string, voci: Date = teraz()): string {
  const d = naDate(s);
  if (!d) return "";
  const r = rozdielDni(d, voci);
  if (r === 0) return "Dnes";
  if (r === 1) return "Včera";
  const text = d.getUTCFullYear() === voci.getUTCFullYear() ? fDen.format(d) : fDenRok.format(d);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function datumDlho(s: string | null | undefined): string {
  const d = naDate(s);
  return d ? fDenRok.format(d) : "";
}

export function datumKratko(s: string | null | undefined): string {
  const d = naDate(s);
  return d ? fKratko.format(d) : "";
}

/** „dnes o 14:20“, „včera o 9:05“, „pred 3 dňami“, „12. novembra“. */
export function kedy(s: string | null | undefined, voci: Date = teraz()): string {
  const d = naDate(s);
  if (!d) return "";
  const r = rozdielDni(d, voci);
  if (r <= 0) return `dnes o ${fCas.format(d)}`;
  if (r === 1) return `včera o ${fCas.format(d)}`;
  if (r < 7) return `pred ${r} dňami`;
  if (r < 14) return "pred týždňom";
  if (r < 31) return `pred ${Math.floor(r / 7)} týždňami`;
  return d.getUTCFullYear() === voci.getUTCFullYear() ? fKratkoBezRoka.format(d) : fKratko.format(d);
}

/** „38 s“, „4 min 12 s“, „1 h 5 min“. */
export function dlzka(sekundy: number): string {
  const s = Math.max(0, Math.round(sekundy));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return m > 0 ? `${h} h ${m} min` : `${h} h`;
  const zvysok = s % 60;
  return zvysok > 0 && m < 10 ? `${m} min ${zvysok} s` : `${m} min`;
}

/** Slovenský tvar podľa počtu: sklon(3, "hovor", "hovory", "hovorov"). */
export function sklon(n: number, jeden: string, dvaAzStyri: string, viac: string): string {
  if (n === 1) return jeden;
  if (n >= 2 && n <= 4) return dvaAzStyri;
  return viac;
}

const fDenMesiac = f({ day: "numeric", month: "numeric" });
const fMesiac = f({ month: "long", year: "numeric" });

/** Krátky dátum do stĺpca zoznamu: „Dnes“, „Včera“, „10. 12.“, „10. 12. 2025“. */
export function denStlpec(s: string | null | undefined, voci: Date = teraz()): string {
  const d = naDate(s);
  if (!d) return "";
  const r = rozdielDni(d, voci);
  if (r === 0) return "Dnes";
  if (r === 1) return "Včera";
  return d.getUTCFullYear() === voci.getUTCFullYear() ? fDenMesiac.format(d) : fKratko.format(d);
}

/** „December 2026“ */
export function mesiac(s: string | null | undefined): string {
  const d = naDate(s);
  if (!d) return "";
  const t = fMesiac.format(d);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** „Štvrtok 10. decembra 2026 o 14:20“ */
export function datumACas(s: string | null | undefined): string {
  const d = naDate(s);
  if (!d) return "";
  const t = `${fDenRok.format(d)} o ${fCas.format(d)}`;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Dnešný dátum: „Pondelok 14. decembra 2026“ */
export function dnesnyDatum(): string {
  const t = fDenRok.format(teraz());
  return t.charAt(0).toUpperCase() + t.slice(1);
}
