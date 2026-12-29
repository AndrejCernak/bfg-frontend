"use client";

import type { ReactNode } from "react";

import { IkonaHladat } from "./ikony";
import { pole } from "./ui";

export function Hladanie({ hodnota, zmen, popis, sirka = "sm:w-96" }: { hodnota: string; zmen: (v: string) => void; popis: string; sirka?: string }) {
  return (
    <label className={`relative block w-full ${sirka}`}>
      <span className="sr-only">{popis}</span>
      <IkonaHladat width={18} height={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tlmena" />
      <input type="search" value={hodnota} onChange={(e) => zmen(e.target.value)} placeholder={popis} className={`${pole} rounded-full! py-2! max-sm:pr-3! pl-10! placeholder:text-ellipsis`} />
    </label>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 sm:mb-4">{children}</div>;
}

export function Pocet({ children }: { children: ReactNode }) {
  return <p className="text-sm text-tlmena">{children}</p>;
}
