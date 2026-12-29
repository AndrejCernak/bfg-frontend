import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";

import { TmavaStranka } from "@/components/tmava-stranka";
import { nacitaj } from "@/lib/frappe";
import { adresaWebu, overZiadost } from "@/lib/oauth";
import { Suhlas } from "./formular";

export const metadata: Metadata = { title: "Prepojenie s Claude" };

export default function PovoleniePristupu({ searchParams }: PageProps<"/oauth/authorize">) {
  return (
    <TmavaStranka>
      <Suspense fallback={<p className="text-tlmena">Načítavam…</p>}>
        <Obsah searchParams={searchParams} />
      </Suspense>
    </TmavaStranka>
  );
}

const nadpis = "text-[1.7rem] leading-tight font-bold tracking-[-0.02em]";

async function Obsah({ searchParams }: { searchParams: PageProps<"/oauth/authorize">["searchParams"] }) {
  const q: Record<string, string> = {};
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") q[k] = v;
  const v = overZiadost(q, adresaWebu(await headers()));
  if ("chyba" in v) {
    return (
      <>
        <h1 className={nadpis}>Prepojenie sa nedá vytvoriť</h1>
        <p className="mt-2 text-tlmena">{v.chyba}</p>
      </>
    );
  }
  const ja = await nacitaj<{ meno: string }>("web_ja", { akcia: "overenie" }, `/oauth/authorize?${new URLSearchParams(q)}`);
  const z = v.ziadost;
  return (
    <>
      <h1 className={nadpis}>Povoliť prístup pre {z.aplikacia}?</h1>
      <p className="mt-2 text-tlmena">
        Prihlásený: <span className="font-bold text-atrament">{ja.meno}</span>
      </p>
      <ul className="mt-6 space-y-2.5">
        {[
          "uvidí klientov, úlohy, e-maily, zhrnutia hovorov, výkazy a reporty",
          "bude môcť vytvárať a meniť úlohy a klientov, zapisovať váš čas a zaraďovať e-maily",
          "bude môcť zmazať zápis času, úlohu bez zapísaného času a prázdneho klienta, vždy až po vašom súhlase",
        ].map((x) => (
          <li key={x} className="relative pl-5 before:absolute before:top-[0.55em] before:left-0 before:size-2 before:rounded-[2px] before:bg-tyrkys">
            {x}
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-tlmena">
        Po povolení sa vrátite na <span className="font-bold text-atrament">{z.host}</span>. Prepojenie zrušíte kedykoľvek v Nastaveniach.
        {z.lokalna && " Pokračujte, len ak ste prepojenie práve spustili v Claude Code na tomto počítači."}
      </p>
      <Suhlas ziadost={q} />
    </>
  );
}
