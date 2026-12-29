"use client";

import { type RefObject, useLayoutEffect } from "react";

const MEDZERA = 4;
const OKRAJ = 8;
const NAJVYSSI = 326; // sedem a pol riadku: vidno, že zoznam pokračuje

/**
 * Ukáže rozbalený zoznam pri poli či tlačidle. Je to popover, čiže leží nad celou stránkou aj nad oknom
 * a nič ho neoreže. Keď dole nie je miesto, otvorí sa nahor. Pri zmene obsahu (hľadanie) sa umiestni nanovo.
 */
export function useUkotvenie(otvorene: boolean, kotva: RefObject<HTMLElement | null>, zoznam: RefObject<HTMLElement | null>, zarovnanie: "vlavo" | "vpravo" = "vlavo", obsah = "") {
  useLayoutEffect(() => {
    const k = kotva.current;
    const z = zoznam.current;
    if (!otvorene || !k || !z) return;
    if (!z.matches(":popover-open")) z.showPopover?.();

    const umiestni = () => {
      const sirka = document.documentElement.clientWidth;
      const vyska = window.innerHeight;
      // Safari na iPhone pri vysunutej klávesnici meria prvky inak, než ich umiestňuje. O koľko, to sa zistí tu.
      z.style.bottom = "auto";
      z.style.top = "0px";
      const posun = z.getBoundingClientRect().top;
      const r = k.getBoundingClientRect();
      // Viditeľná časť stránky, na mobile bez klávesnice.
      const v = window.visualViewport;
      const vrch = v ? v.offsetTop + posun : 0;
      const spodok = v ? vrch + v.height : vyska;
      const dole = spodok - r.bottom - MEDZERA - OKRAJ;
      const hore = r.top - vrch - MEDZERA - OKRAJ;
      const nahor = dole < Math.min(NAJVYSSI, z.scrollHeight) && hore > dole;
      z.style.minWidth = `${r.width}px`;
      z.style.maxHeight = `${Math.min(NAJVYSSI, nahor ? hore : dole)}px`;
      z.style.top = nahor ? "auto" : `${r.bottom - posun + MEDZERA}px`;
      z.style.bottom = nahor ? `${vyska - r.top + posun + MEDZERA}px` : "auto";
      const vlavo = zarovnanie === "vpravo" ? r.right - z.offsetWidth : r.left;
      z.style.left = `${Math.max(OKRAJ, Math.min(vlavo, sirka - z.offsetWidth - OKRAJ))}px`;
    };
    const priPosune = (e: Event) => e.target !== z && umiestni();

    umiestni();
    window.addEventListener("scroll", priPosune, true);
    window.addEventListener("resize", umiestni);
    window.visualViewport?.addEventListener("resize", umiestni);
    window.visualViewport?.addEventListener("scroll", umiestni);
    return () => {
      window.removeEventListener("scroll", priPosune, true);
      window.removeEventListener("resize", umiestni);
      window.visualViewport?.removeEventListener("resize", umiestni);
      window.visualViewport?.removeEventListener("scroll", umiestni);
    };
  }, [otvorene, kotva, zoznam, zarovnanie, obsah]);
}

/** Vzhľad rozbaleného zoznamu, rovnaký pri výberoch aj pri stave úlohy. */
export const rozbaleny =
  "fixed inset-auto z-50 w-max max-w-[min(26rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain rounded-xl border border-linka-silna bg-white p-1 text-base font-normal text-atrament shadow-[0_12px_32px_rgb(11_26_29/0.16)]";
