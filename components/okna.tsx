"use client";

import { type ReactNode, Suspense, createContext, use, useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { Ja } from "@/lib/ja";
import { IkonaHodiny, IkonaHotovo, IkonaPlus, IkonaZavriet } from "./ikony";
import { type CielCasu, OknoCasu } from "./okno-casu";
import { type NovaUloha, OknoNovejUlohy, OknoUlohy } from "./okno-ulohy";
import { tlacidlo } from "./ui";

// Okná na zápis času a na úlohu sú jedny pre celý web. Otvoria sa odkiaľkoľvek cez useOkna().

type Otvorene = { typ: "cas"; ciel: CielCasu } | { typ: "uloha"; id: string; dokoncit: boolean } | { typ: "nova"; navrh: NovaUloha };

type Okna = {
  zapisCasu: (ciel: CielCasu) => void;
  /** `dokoncit` rovno otvorí otázku na čas pred dokončením. */
  uloha: (id: string, dokoncit?: boolean) => void;
  novaUloha: (navrh?: NovaUloha) => void;
  oznam: (text: string, chyba?: boolean) => void;
};

const KontextOkien = createContext<Okna | null>(null);
const KontextJa = createContext<Promise<Ja> | null>(null);

export function useOkna(): Okna {
  const o = useContext(KontextOkien);
  if (!o) throw new Error("useOkna mimo OknaWebu");
  return o;
}

/** Prihlásený používateľ. Komponent musí byť v <Suspense>. */
export function useJa(): Ja {
  const p = useContext(KontextJa);
  if (!p) throw new Error("useJa mimo OknaWebu");
  return use(p);
}

export function OknaWebu({ ja, children }: { ja: Promise<Ja>; children: ReactNode }) {
  const [otvorene, setOtvorene] = useState<Otvorene | null>(null);
  const [oznamenie, setOznamenie] = useState<{ text: string; chyba: boolean; n: number } | null>(null);
  const zavri = useCallback(() => setOtvorene(null), []);

  const okna = useMemo<Okna>(
    () => ({
      zapisCasu: (ciel) => setOtvorene({ typ: "cas", ciel }),
      uloha: (id, dokoncit = false) => setOtvorene({ typ: "uloha", id, dokoncit }),
      novaUloha: (navrh = {}) => setOtvorene({ typ: "nova", navrh }),
      oznam: (text, chyba = false) => setOznamenie((o) => ({ text, chyba, n: (o?.n ?? 0) + 1 })),
    }),
    [],
  );

  useEffect(() => {
    if (!oznamenie) return;
    const c = setTimeout(() => setOznamenie(null), oznamenie.chyba ? 8000 : 4500);
    return () => clearTimeout(c);
  }, [oznamenie]);

  return (
    <KontextJa value={ja}>
      <KontextOkien value={okna}>
        {children}
        {otvorene && (
          <Suspense fallback={null}>
            {otvorene.typ === "cas" && <OknoCasu ciel={otvorene.ciel} zavri={zavri} />}
            {otvorene.typ === "uloha" && <OknoUlohy key={otvorene.id} id={otvorene.id} dokoncit={otvorene.dokoncit} zavri={zavri} />}
            {otvorene.typ === "nova" && <OknoNovejUlohy navrh={otvorene.navrh} zavri={zavri} />}
          </Suspense>
        )}
        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-5 lg:bottom-6">
          {oznamenie && (
            <p key={oznamenie.n} className="flex animate-okno items-center gap-2.5 rounded-3xl bg-antracit py-3 pr-6 pl-4 leading-snug font-bold text-white shadow-[0_12px_32px_rgb(11_26_29/0.3)]">
              {oznamenie.chyba ? <IkonaZavriet className="shrink-0 text-tyrkys" /> : <IkonaHotovo className="shrink-0 text-tyrkys" />}
              {oznamenie.text}
            </p>
          )}
        </div>
      </KontextOkien>
    </KontextJa>
  );
}

// ---------- Tlačidlá, ktoré okná otvárajú ----------

export function ZapisatCas({ ciel, vzhlad = "male", children = "Zapísať čas" }: { ciel: CielCasu; vzhlad?: keyof typeof tlacidlo; children?: ReactNode }) {
  const { zapisCasu } = useOkna();
  return (
    <button type="button" onClick={() => zapisCasu(ciel)} className={tlacidlo[vzhlad]}>
      <IkonaHodiny width={vzhlad === "male" ? 15 : 18} height={vzhlad === "male" ? 15 : 18} />
      {children}
    </button>
  );
}

export function NovaUlohaTlacidlo({ navrh, vzhlad = "hlavne", children = "Nová úloha" }: { navrh?: NovaUloha; vzhlad?: keyof typeof tlacidlo; children?: ReactNode }) {
  const { novaUloha } = useOkna();
  return (
    <button type="button" onClick={() => novaUloha(navrh)} className={tlacidlo[vzhlad]}>
      <IkonaPlus width={vzhlad === "male" ? 15 : 18} height={vzhlad === "male" ? 15 : 18} />
      {children}
    </button>
  );
}
