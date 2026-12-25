"use client";

import { useActionState } from "react";

import { tlacidlo } from "@/components/ui";
import { rozhodnut } from "./actions";

export function Suhlas({ ziadost }: { ziadost: Record<string, string> }) {
  const [chyba, akcia, caka] = useActionState(rozhodnut.bind(null, ziadost), "");
  return (
    <form action={akcia} className="mt-7">
      {chyba && (
        <p role="alert" className="mb-4 font-bold text-varovanie">
          {chyba}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" name="volba" value="povolit" disabled={caka} className={`${tlacidlo.hlavne} flex-1`}>
          {caka ? "Pripájam…" : "Povoliť"}
        </button>
        <button type="submit" name="volba" value="zamietnut" disabled={caka} className={`${tlacidlo.vedlajsie} flex-1`}>
          Nepovoliť
        </button>
      </div>
    </form>
  );
}
