"use client";

import { tlacidlo } from "@/components/ui";

export default function Chyba({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="max-w-lg py-10">
      <h1 className="text-[1.6rem] font-semibold tracking-tight">Údaje sa nepodarilo načítať</h1>
      <p className="mt-2 text-tlmena">
        Server teraz neodpovedá. Skúste to, prosím, o chvíľu znova. Ak to nepomôže, dajte vedieť správcovi.
      </p>
      <button type="button" onClick={() => retry()} className={`${tlacidlo} mt-6`}>
        Skúsiť znova
      </button>
    </div>
  );
}
