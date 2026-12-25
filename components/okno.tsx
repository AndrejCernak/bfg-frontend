"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";

import { IkonaZavriet } from "./ikony";

/** Okno nad stránkou (na mobile vysunuté zdola). Zavrie ho Esc, krížik alebo kliknutie vedľa. */
export function Okno({
  nadpis,
  nadtitulok,
  zavri,
  siroke = false,
  children,
}: {
  nadpis: ReactNode;
  nadtitulok?: ReactNode;
  zavri: () => void;
  siroke?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const stlacenieVedla = useRef(false);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d || d.open) return;
    d.showModal();
    // Na dotykovom displeji by sa hneď vysunula klávesnica a zakryla okno, preto len pri myši.
    const prve = matchMedia("(pointer: fine)").matches ? d.querySelector<HTMLElement>("[data-zameraj]") : null;
    (prve ?? d).focus();
  }, []);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={id}
      onClose={(e) => e.target === ref.current && zavri()}
      onPointerDown={(e) => (stlacenieVedla.current = e.target === ref.current)}
      onClick={(e) => {
        if (stlacenieVedla.current && e.target === ref.current) ref.current?.close();
      }}
      className={`mx-auto mt-auto mb-0 max-h-[92dvh] w-full outline-none max-w-none animate-okno flex-col overflow-hidden rounded-t-karta bg-white p-0 text-atrament shadow-[0_24px_80px_rgb(11_26_29/0.35)] open:flex sm:my-auto sm:w-[calc(100%-2.5rem)] sm:rounded-karta ${
        siroke ? "sm:max-w-3xl" : "sm:max-w-lg"
      }`}
    >
      <div className="flex shrink-0 items-start justify-between gap-4 bg-antracit px-6 pt-5 pb-4.5 text-svetly">
        <div className="min-w-0">
          {nadtitulok && <p className="mb-1 truncate text-[0.72rem] font-bold tracking-[0.16em] text-tyrkys uppercase">{nadtitulok}</p>}
          <h2 id={id} className="text-[1.3rem] leading-snug font-bold tracking-[-0.015em] text-balance">
            {nadpis}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Zavrieť"
          className="-mt-1 -mr-2 rounded-full p-2 text-sivy transition-colors hover:bg-antracit-3 hover:text-white"
        >
          <IkonaZavriet />
        </button>
      </div>
      {children}
    </dialog>
  );
}

// Výšku určuje obsah a pri veľkom okne sa telo zmenší a posúva. Pozor na flex-1: jeho základná výška 0
// v Safari zloží okno len na hlavičku.
export const oknoFormular = "flex min-h-0 flex-initial flex-col";
export const oknoTelo = "min-h-0 flex-initial overflow-y-auto px-6 py-5";
export const oknoPata = "flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-linka bg-white px-6 py-4";
