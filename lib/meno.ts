/** Iniciály pre kruhový avatar: „Ing. Róbert Kováč“ → „RK“. */
export function inicialy(meno: string): string {
  const slova = meno
    .replace(/^(Ing|Mgr|Bc|JUDr|MUDr|PhDr|RNDr|doc|prof|PaedDr|MVDr)\.\s*/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return ((slova[0]?.[0] ?? "") + (slova.length > 1 ? slova[slova.length - 1][0] : "")).toUpperCase();
}
