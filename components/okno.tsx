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

  // iPhone pri písaní v okne posunie aj stránku pod ním. Po zavretí sa vráti tam, kde bola.
  useEffect(() => {
    const y = window.scrollY;
    return () => window.scrollTo({ top: y, behavior: "instant" });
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
      <div className="flex shrink-0 items-start justify-between gap-4 bg-antracit px-5 pt-4 pb-3.5 text-svetly sm:px-6 sm:pt-5 sm:pb-4.5">
        <div className="min-w-0">
          {nadtitulok && <p className="mb-1 truncate text-[0.72rem] font-bold tracking-[0.16em] text-tyrkys uppercase">{nadtitulok}</p>}
          <h2 id={id} className="text-[1.15rem] leading-snug font-bold tracking-[-0.015em] text-balance sm:text-[1.3rem]">
            {nadpis}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Zavrieť"
          className="-mt-1.5 -mr-2.5 rounded-full p-2.5 text-sivy transition-colors hover:bg-antracit-3 hover:text-white"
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
export const oknoTelo = "min-h-0 flex-initial overflow-y-auto overscroll-contain px-5 py-4.5 sm:px-6 sm:py-5";
// Na mobile je hlavné tlačidlo na celú šírku. „Zavrieť“ je tam zbytočné, okno má krížik (trieda oknoZavriet).
export const oknoPata =
  "flex shrink-0 items-center justify-end gap-2 border-t border-linka bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:[&>button]:flex-1 max-sm:[&>button]:py-3 sm:flex-wrap sm:px-6 sm:py-4";
export const oknoZavriet = "max-sm:hidden";
