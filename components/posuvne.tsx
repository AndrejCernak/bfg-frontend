"use client";

import { type ComponentProps, useEffect, useRef } from "react";

/** Rad záložiek, ktorý sa na mobile posúva do strany. Vybraná záložka je vždy vidieť. */
export function Posuvne({ vybrane, className = "", ...zvysok }: ComponentProps<"div"> & { vybrane: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rad = ref.current;
    const v = rad?.querySelector<HTMLElement>("[aria-current=page], [aria-selected=true], [aria-pressed=true]");
    if (rad && v) rad.scrollLeft = v.offsetLeft - (rad.clientWidth - v.offsetWidth) / 2;
  }, [vybrane]);
  return <div ref={ref} className={`posuvne relative flex ${className}`} {...zvysok} />;
}
