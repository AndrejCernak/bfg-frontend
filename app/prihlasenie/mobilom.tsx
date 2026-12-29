"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { encode } from "uqr";

import { tlacidlo } from "@/components/ui";
import type { StavQr } from "./qr/spolocne";

type Stav = { typ: "nacitava" } | { typ: "kod"; kod: string } | { typ: "vyprsal" } | { typ: "chyba" } | { typ: "prihlaseny" };

const pauza = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Prihlásenie na počítači naskenovaním QR kódu v mobilnej appke. Na mobile sa nezobrazuje. */
export function PrihlasenieMobilom() {
  const kam = useSearchParams().get("kam") ?? "/";
  const [stav, setStav] = useState<Stav>({ typ: "nacitava" });
  const [pokus, setPokus] = useState(0);

  useEffect(() => {
    if (!window.matchMedia("(min-width: 48rem)").matches) return;
    let plati = true;
    (async () => {
      try {
        const res = await fetch("/prihlasenie/qr", { method: "POST" });
        const q = (await res.json()) as { ok: boolean; kod: string; platiS: number };
        if (!plati) return;
        if (!q.ok) return setStav({ typ: "chyba" });
        setStav({ typ: "kod", kod: q.kod });
        const koniec = Date.now() + q.platiS * 1000;
        while (plati && Date.now() < koniec) {
          await pauza(2000);
          if (!plati || document.hidden) continue;
          const o = await fetch("/prihlasenie/qr/stav", { method: "POST" }).catch(() => null);
          const s = o?.ok ? ((await o.json()) as { stav: StavQr }).stav : "caka";
          if (!plati) return;
          if (s === "prihlaseny") {
            setStav({ typ: "prihlaseny" });
            // Len adresy tohto webu.
            return window.location.replace(/^\/(?![/\\])/.test(kam) ? kam : "/");
          }
          if (s === "vyprsalo") break;
        }
        if (plati) setStav({ typ: "vyprsal" });
      } catch {
        if (plati) setStav({ typ: "chyba" });
      }
    })();
    return () => {
      plati = false;
    };
  }, [pokus, kam]);

  const nanovo = () => {
    setStav({ typ: "nacitava" });
    setPokus((p) => p + 1);
  };

  return (
    <section aria-labelledby="qr-nadpis" className="border-linka-silna max-md:hidden md:border-l md:pl-12">
      <h2 id="qr-nadpis" className="text-[1.15rem] leading-tight font-bold tracking-[-0.015em]">
        Alebo mobilom
      </h2>
      <div className="relative mt-4 aspect-square w-full">
        {stav.typ === "kod" ? (
          <Qr text={`bfgclient://web?kod=${stav.kod}`} />
        ) : (
          <div className="grid size-full place-items-center rounded-karta bg-mata p-5 text-center">
            {stav.typ === "nacitava" && <p className="text-tlmena">Načítavam…</p>}
            {stav.typ === "prihlaseny" && <p className="font-bold">Prihlasujem…</p>}
            {(stav.typ === "vyprsal" || stav.typ === "chyba") && (
              <div>
                <p className="mb-3 text-[0.94rem]">{stav.typ === "vyprsal" ? "Kód vypršal." : "Kód sa nepodarilo načítať."}</p>
                <button type="button" onClick={nanovo} className={tlacidlo.vedlajsie}>
                  Nový kód
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="mt-4 text-[0.94rem] text-tlmena">
        Poradcovia: v mobilnej appke ťuknite na <span className="font-bold text-atrament">Prihlásiť počítač</span> a namierte na kód.
      </p>
    </section>
  );
}

function Qr({ text }: { text: string }) {
  const { cesta, strana } = useMemo(() => {
    const { data, size } = encode(text, { ecc: "M", border: 0 });
    let d = "";
    data.forEach((riadok, y) => riadok.forEach((plne, x) => plne && (d += `M${x} ${y}h1v1h-1z`)));
    return { cesta: d, strana: size };
  }, [text]);
  return (
    <svg role="img" aria-label="QR kód na prihlásenie" viewBox={`0 0 ${strana} ${strana}`} shapeRendering="crispEdges" className="size-full text-antracit">
      <path d={cesta} fill="currentColor" />
    </svg>
  );
}
