"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { zmenitStavUlohy } from "@/app/actions";
import type { StavUlohy, Uloha } from "@/lib/ulohy";
import { IkonaHotovo, IkonaVpravo } from "./ikony";
import { useOkna } from "./okna";
import { rozbaleny, useUkotvenie } from "./ukotvenie";

export const PO_ZMENE: Record<StavUlohy, string> = {
  Aktívna: "Úloha je znova aktívna",
  Dokončená: "Úloha je dokončená",
  Zrušená: "Úloha je zrušená",
};

const BODKA: Record<StavUlohy, string> = { Aktívna: "bg-tyrkys", Dokončená: "bg-petrol", Zrušená: "bg-sivy" };

/** Do ktorých stavov sa dá úloha prepnúť, prípadne prečo nie. Rovnaké pravidlá overuje Frappe (zmen_stav_ulohy). */
export function moznostiStavu(u: Pick<Uloha, "stav" | "minuty">): { stav: StavUlohy; dovod?: string }[] {
  const uzavreta = u.stav !== "Aktívna";
  return [
    { stav: "Aktívna" },
    { stav: "Dokončená", dovod: uzavreta && u.stav !== "Dokončená" ? "Najprv ju vráťte medzi aktívne." : undefined },
    {
      stav: "Zrušená",
      dovod: u.stav === "Zrušená" ? undefined : uzavreta ? "Najprv ju vráťte medzi aktívne." : u.minuty > 0 ? "Má zapísaný čas, dá sa už len dokončiť." : undefined,
    },
  ];
}

/** Stav úlohy ako tlačidlo s ponukou. Dá sa zmeniť bez otvorenia úlohy: na karte aj v zozname. */
export function StavUlohyMenu({ u }: { u: Uloha }) {
  const okna = useOkna();
  const [otvorene, setOtvorene] = useState(false);
  const [caka, spusti] = useTransition();
  const obal = useRef<HTMLDivElement>(null);
  const tlacidlo = useRef<HTMLButtonElement>(null);
  const ponuka = useRef<HTMLDivElement>(null);
  useUkotvenie(otvorene, tlacidlo, ponuka, "vpravo");

  useEffect(() => {
    if (otvorene) ponuka.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus();
  }, [otvorene]);

  const zavri = () => {
    setOtvorene(false);
    tlacidlo.current?.focus();
  };
  const prepni = (stav: StavUlohy) => {
    zavri();
    if (stav === u.stav) return;
    // Bez zapísaného času sa pri dokončení spýta, či ho netreba doplniť.
    if (stav === "Dokončená" && u.minuty === 0) return okna.uloha(u.id, true);
    spusti(async () => {
      const v = await zmenitStavUlohy(u.id, stav);
      okna.oznam(v.ok ? PO_ZMENE[stav] : v.chyba, !v.ok);
    });
  };

  return (
    <div
      ref={obal}
      className="relative"
      onMouseDown={(e) => e.preventDefault()} // Safari by inak ponuku zavrelo skôr, než sa stihne vybrať
      onBlur={(e) => {
        if (!obal.current?.contains(e.relatedTarget)) setOtvorene(false);
      }}
      onKeyDown={(e) => {
        if (!otvorene) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          zavri();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const p = [...(ponuka.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? [])];
          const i = p.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1);
          p[(i + p.length) % p.length]?.focus();
        }
      }}
    >
      <button
        ref={tlacidlo}
        type="button"
        disabled={caka}
        aria-haspopup="menu"
        aria-expanded={otvorene}
        aria-label={`Stav: ${u.stav}. Zmeniť stav úlohy ${u.nazov}`}
        onClick={() => setOtvorene(!otvorene)}
        className="relative inline-flex items-center gap-1.5 rounded-full border border-linka-silna bg-white py-0.5 pr-1.5 pl-2.5 text-sm before:absolute before:-inset-x-1 before:-inset-y-2 pointer-coarse:py-1.5 pointer-coarse:pr-2 pointer-coarse:pl-3 font-normal whitespace-nowrap text-atrament transition-colors enabled:hover:border-petrol enabled:hover:bg-mata disabled:opacity-55"
      >
        <span aria-hidden className={`size-2 rounded-full ${BODKA[u.stav]}`} />
        {u.stav}
        <IkonaVpravo width={14} height={14} className="rotate-90 text-petrol" />
      </button>
      {otvorene && (
        <div ref={ponuka} popover="manual" role="menu" aria-label="Stav úlohy" className={rozbaleny}>
          {moznostiStavu(u).map(({ stav, dovod }) => (
            <button
              key={stav}
              type="button"
              role="menuitemradio"
              aria-checked={stav === u.stav}
              aria-disabled={Boolean(dovod)}
              onClick={() => !dovod && prepni(stav)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left outline-none pointer-coarse:py-3 ${dovod ? "cursor-not-allowed! text-tlmena" : "hover:bg-mata focus-visible:bg-mata"}`}
            >
              <span aria-hidden className={`size-2 shrink-0 rounded-full ${BODKA[stav]} ${dovod ? "opacity-50" : ""}`} />
              <span className="flex-1">
                <span className={stav === u.stav ? "font-bold" : ""}>{stav}</span>
                {dovod && <span className="block max-w-52 text-sm leading-snug">{dovod}</span>}
              </span>
              {stav === u.stav && <IkonaHotovo width={18} height={18} className="shrink-0 text-petrol" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
