"use client";

import { IkonaHladat } from "./ikony";

export function Hladanie({
  hodnota,
  zmen,
  popis,
}: {
  hodnota: string;
  zmen: (v: string) => void;
  popis: string;
}) {
  return (
    <label className="relative block w-full sm:max-w-sm">
      <span className="sr-only">{popis}</span>
      <IkonaHladat
        width={18}
        height={18}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slaba"
      />
      <input
        type="search"
        value={hodnota}
        onChange={(e) => zmen(e.target.value)}
        placeholder={popis}
        className="w-full rounded-md border border-linka-silna bg-white py-2 pr-3 pl-10 outline-none placeholder:text-slaba focus:border-znacka focus:ring-3 focus:ring-znacka/10"
      />
    </label>
  );
}

export function Panel({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-3">{children}</div>;
}

export function Pocet({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-slaba tabular-nums">{children}</p>;
}
