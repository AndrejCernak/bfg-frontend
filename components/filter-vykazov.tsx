"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Výber poradcu vo výkazoch (len vedenie). Zmena hneď prepne zoznam. */
export function VyberPoradcu({
  poradcovia,
  vybrany,
  mesiac,
  klient,
}: {
  poradcovia: { id: string; meno: string }[];
  vybrany: string;
  mesiac: string;
  klient: string;
}) {
  const router = useRouter();
  const [caka, spusti] = useTransition();
  return (
    <label className="flex items-center gap-2">
      <span className="text-sm text-tlmena">Poradca</span>
      <select
        value={vybrany}
        disabled={caka}
        onChange={(e) => {
          const q = new URLSearchParams({ mesiac });
          if (e.target.value) q.set("poradca", e.target.value);
          if (klient) q.set("klient", klient);
          spusti(() => router.push(`/vykazy?${q}`));
        }}
        className="rounded-md border border-linka-silna bg-white px-3 py-1.5 outline-none focus:border-znacka focus:ring-3 focus:ring-znacka/10"
      >
        <option value="">Všetci poradcovia</option>
        {poradcovia.map((p) => (
          <option key={p.id} value={p.id}>
            {p.meno}
          </option>
        ))}
      </select>
    </label>
  );
}
