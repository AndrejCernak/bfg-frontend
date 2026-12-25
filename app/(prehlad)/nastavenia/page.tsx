import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";

import { Tim, PrepojenieClaude } from "@/components/nastavenia";
import { Hlavicka, Nacitavanie } from "@/components/ui";
import { kedy } from "@/lib/datum";
import { nacitaj } from "@/lib/frappe";

export const metadata: Metadata = { title: "Nastavenia" };

export default function NastaveniaStranka() {
  return (
    <Suspense fallback={<Nacitavanie riadky={8} />}>
      <Obsah />
    </Suspense>
  );
}

export type ClenTimu = { id: string; meno: string; email: string; zodpovednost: string; aktivne: number };

async function Obsah() {
  const [tim, claude, h] = await Promise.all([
    nacitaj<{ poradcovia: ClenTimu[] }>("web_ja", { akcia: "tim" }),
    nacitaj<{ prepojenia: { aplikacia: string; od: string | null; naposledy: string | null }[] }>("web_ja", { akcia: "claude" }),
    headers(),
  ]);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const adresa = `${/^(localhost|127\.)/.test(host) ? "http" : "https"}://${host}/mcp`;
  return (
    <>
      <Hlavicka nadpis="Nastavenia" />
      <div className="max-w-4xl space-y-14">
        <PrepojenieClaude adresa={adresa} prepojenia={claude.prepojenia.map((p) => ({ aplikacia: p.aplikacia, naposledy: kedy(p.naposledy) }))} />
        <Tim poradcovia={tim.poradcovia} />
      </div>
    </>
  );
}
