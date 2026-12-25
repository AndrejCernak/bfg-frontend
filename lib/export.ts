import "server-only";

import writeExcelFile, { type SheetData } from "write-excel-file/node";

import { naDate } from "./datum";
import type { Hodnota, TypStlpca } from "./report";
import { hms } from "./trvanie";

// Tabuľka ako súbor: CSV pre slovenský Excel (oddeľovač „;“, desatinná čiarka, BOM kvôli diakritike)
// alebo skutočný .xlsx s hlavičkou, dátumami a trvaním, s ktorým sa dá ďalej počítať.

export type Tabulka = {
  subor: string;
  harok: string;
  stlpce: { kluc: string; nazov: string; typ: TypStlpca; sirka?: number }[];
  riadky: Record<string, Hodnota>[];
  sucty?: Record<string, number>;
};

const SIRKA: Record<TypStlpca, number> = { text: 26, cislo: 12, trvanie: 16, datum: 18 };

function textBunky(h: Hodnota, typ: TypStlpca): string {
  if (h === null || h === undefined || h === "") return "";
  if (typ === "trvanie") return hms(Number(h));
  if (typ === "datum") {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(String(h));
    return m ? `${m[3]}.${m[2]}.${m[1]}${m[4] ? ` ${m[4]}` : ""}` : String(h);
  }
  if (typ === "cislo") return String(h).replace(".", ",");
  // Text, ktorý by Excel spustil ako vzorec, ostane textom.
  const s = String(h);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

function csv(t: Tabulka): string {
  const bunka = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const riadky = [t.stlpce.map((s) => s.nazov), ...t.riadky.map((r) => t.stlpce.map((s) => textBunky(r[s.kluc], s.typ)))];
  if (t.sucty) riadky.push(t.stlpce.map((s, i) => (i === 0 ? "Spolu" : s.kluc in t.sucty! ? textBunky(t.sucty![s.kluc], s.typ) : "")));
  return `\uFEFF${riadky.map((r) => r.map(bunka).join(";")).join("\r\n")}\r\n`;
}

function bunkaXlsx(h: Hodnota, typ: TypStlpca, tucne = false) {
  const styl = tucne ? ({ fontWeight: "bold" } as const) : {};
  if (h === null || h === undefined || h === "") return null;
  if (typ === "trvanie") return { value: Number(h) / 86_400, type: Number, format: "[h]:mm:ss", ...styl };
  if (typ === "cislo") return { value: Number(h), type: Number, ...styl };
  if (typ === "datum") {
    const d = naDate(String(h));
    if (d) return { value: d, type: Date, format: String(h).length > 10 ? "dd.mm.yyyy hh:mm" : "dd.mm.yyyy", ...styl };
  }
  return { value: String(h), type: String, ...styl };
}

async function xlsx(t: Tabulka): Promise<Buffer> {
  const data: SheetData = [
    t.stlpce.map((s) => ({ value: s.nazov, type: String, fontWeight: "bold", backgroundColor: "#0B1A1D", textColor: "#FFFFFF" })),
    ...t.riadky.map((r) => t.stlpce.map((s) => bunkaXlsx(r[s.kluc], s.typ))),
  ];
  if (t.sucty) data.push(t.stlpce.map((s, i) => (i === 0 ? { value: "Spolu", type: String, fontWeight: "bold" } : s.kluc in t.sucty! ? bunkaXlsx(t.sucty![s.kluc], s.typ, true) : null)));
  return writeExcelFile(data, {
    sheet: t.harok.slice(0, 31),
    columns: t.stlpce.map((s) => ({ width: s.sirka ?? SIRKA[s.typ] })),
    stickyRowsCount: 1,
  }).toBuffer();
}

/** Odpoveď so súborom. Formát „xlsx“, inak CSV. */
export async function suborTabulky(t: Tabulka, format: string | null): Promise<Response> {
  const meno = t.subor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w-]+/g, "-");
  const excel = format === "xlsx";
  return new Response(excel ? new Uint8Array(await xlsx(t)) : csv(t), {
    headers: {
      "Content-Type": excel ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${meno}.${excel ? "xlsx" : "csv"}"`,
      "Cache-Control": "no-store",
    },
  });
}
