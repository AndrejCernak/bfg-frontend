"use client";

import { useState, useTransition } from "react";

import { zmazatCas } from "@/app/actions";
import { useOkna } from "./okna";

/** Zmazanie zápisu času s potvrdením na mieste. */
export function ZmazatZapis({ id, popis }: { id: string; popis: string }) {
  const { oznam } = useOkna();
  const [pyta, setPyta] = useState(false);
  const [caka, spusti] = useTransition();
  const [chyba, setChyba] = useState("");
  const trieda = "text-sm whitespace-nowrap text-tlmena transition-colors pointer-coarse:py-2";
  if (!pyta) {
    return (
      <button type="button" onClick={() => setPyta(true)} aria-label={`Zmazať zápis: ${popis}`} className={`${trieda} hover:text-varovanie`}>
        Zmazať
      </button>
    );
  }
  return (
    <span className="flex flex-col items-end">
      <span className="flex items-end gap-x-3 max-sm:flex-col">
        <button
          type="button"
          autoFocus
          disabled={caka}
          onClick={() =>
            spusti(async () => {
              const v = await zmazatCas(id);
              if (v.ok) oznam("Zápis je zmazaný");
              else setChyba(v.chyba);
            })
          }
          className="text-sm font-bold whitespace-nowrap text-varovanie pointer-coarse:py-2"
        >
          {caka ? "Mažem…" : "Naozaj zmazať"}
        </button>
        <button type="button" onClick={() => setPyta(false)} className={`${trieda} hover:text-atrament`}>
          Nechať
        </button>
      </span>
      {chyba && (
        <span role="alert" className="text-sm text-varovanie">
          {chyba}
        </span>
      )}
    </span>
  );
}
