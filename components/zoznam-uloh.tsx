"use client";

import type { Uloha } from "@/lib/ulohy";
import { ZapisatCas, useOkna } from "./okna";
import { StavUlohyMenu } from "./stav-ulohy";

/** Úlohy v riadkoch: na stránke Úlohy, pri klientovi, hovore a e-maile. Kliknutím sa úloha otvorí. */
export function RiadkyUloh({ ulohy, uzke = false, bezKlienta = false }: { ulohy: Uloha[]; uzke?: boolean; bezKlienta?: boolean }) {
  const { uloha } = useOkna();
  return (
    <ul className={uzke ? "border-t border-linka" : "-mx-3 border-t border-linka"}>
      {ulohy.map((u) => {
        const meta = [
          !bezKlienta && (u.klient || "bez klienta"),
          u.riesitel ? `rieši ${u.riesitel}` : "na rozdelenie",
          u.stav === "Aktívna" ? null : u.uzavreta,
        ].filter(Boolean);
        return (
          <li
            key={u.id}
            className={`relative border-b border-linka transition-colors hover:bg-mata/60 ${
              uzke ? "py-3.5" : "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-3 py-3.5"
            }`}
          >
            <div className="min-w-0 flex-1 basis-72">
              <button type="button" onClick={() => uloha(u.id)} className={`text-left leading-snug font-bold after:absolute after:inset-0 ${u.stav === "Zrušená" ? "text-tlmena" : ""}`}>
                {u.nazov}
              </button>
              <p className="mt-0.5 text-sm text-tlmena">
                {meta.join(" · ")}
                {u.terminText && u.stav === "Aktívna" && (
                  <span className={u.poTermine ? "font-bold text-varovanie" : ""}> · termín {u.terminText}</span>
                )}
              </p>
            </div>
            <div className={`relative flex flex-wrap items-center gap-3 ${uzke ? "mt-2" : ""}`}>
              {u.cas && <span className="font-bold whitespace-nowrap">{u.cas}</span>}
              <StavUlohyMenu u={u} />
              {u.stav === "Aktívna" && (
                <ZapisatCas ciel={{ typ: "uloha", id: u.id, nazov: u.nazov, klientId: u.klientId, klient: u.klient || undefined, poradcaId: u.riesitelId }} />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
