"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useId, useTransition } from "react";

import type { Ja, Volba } from "@/lib/ja";
import { IkonaStiahnut } from "./ikony";
import { useJa } from "./okna";
import { pole, popisPola, tlacidlo } from "./ui";
import { Vyber } from "./vyber";

type Parametre = Record<string, string | undefined>;

export function adresa(zaklad: string, p: Parametre): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) q.set(k, v);
  return q.size ? `${zaklad}?${q}` : zaklad;
}

function usePrepni(zaklad: string, p: Parametre) {
  const router = useRouter();
  const [caka, spusti] = useTransition();
  return [caka, (z: Parametre) => spusti(() => router.push(adresa(zaklad, { ...p, ...z }), { scroll: false }))] as const;
}

export function Stiahnut({ zaklad, parametre, vedlajsie = false }: { zaklad: string; parametre: Parametre; vedlajsie?: boolean }) {
  return (
    <>
      <a href={adresa(zaklad, { ...parametre, format: "xlsx" })} download className={vedlajsie ? tlacidlo.vedlajsie : tlacidlo.hlavne}>
        <IkonaStiahnut width={18} height={18} />
        Excel
      </a>
      <a href={adresa(zaklad, { ...parametre, format: "csv" })} download className={`${tlacidlo.vedlajsie} max-sm:hidden`}>
        <IkonaStiahnut width={18} height={18} />
        CSV
      </a>
    </>
  );
}

/** Poradcovia do výberu, prihlásený má pri mene „(ja)“. */
export const poradcoviaSoMnou = (ja: Ja): Volba[] => ja.poradcovia.map((p) => (p.id === ja.poradca ? { ...p, meno: `${p.meno} (ja)` } : p));

/** Poradca a klient nad výkazmi. Zmena hneď prepne zoznam. */
export function FilterVykazov({ mesiac, poradca, klient }: { mesiac: string; poradca: string; klient: string }) {
  const ja = useJa();
  const [caka, prepni] = usePrepni("/vykazy", { mesiac, poradca, klient });
  return (
    <div className={`grid w-full grid-cols-[1.1fr_1fr] gap-2.5 transition-opacity sm:flex sm:w-auto sm:flex-1 sm:flex-wrap sm:items-center sm:gap-3 ${caka ? "opacity-60" : ""}`}>
      <div className="min-w-0 sm:w-60">
        <Vyber popis="Poradca" volby={poradcoviaSoMnou(ja)} hodnota={poradca} zmen={(p) => prepni({ poradca: p })} prazdna="Všetci poradcovia" prazdnaPole="Poradca: všetci" oble />
      </div>
      <div className="min-w-0 sm:w-60">
        <Vyber popis="Klient" volby={ja.klienti} hodnota={klient} zmen={(k) => prepni({ klient: k })} prazdna="Všetci klienti" prazdnaPole="Klient: všetci" oble />
      </div>
    </div>
  );
}

function Polozka({ nazov, id, children }: { nazov: string; id: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={popisPola}>
        {nazov}
      </label>
      {children}
    </div>
  );
}

/** Obdobie, poradca a klient nad reportom. */
export function FilterReportu({
  parametre,
  osoby,
  obdobia,
  sOsobou,
}: {
  parametre: { od: string; do: string; rozpis: string; poradca: string; osoba: string };
  osoby: Volba[];
  obdobia: { nazov: string; od: string; do: string }[];
  sOsobou: boolean;
}) {
  const ja = useJa();
  const id = useId();
  const [caka, prepni] = usePrepni("/reporty", parametre);
  return (
    <div className={`mb-7 rounded-karta bg-mata p-4 transition-opacity sm:mb-8 sm:p-5 ${caka ? "opacity-60" : ""}`}>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {obdobia.map((o) => {
          const aktivne = o.od === parametre.od && o.do === parametre.do;
          return (
            <button
              key={o.nazov}
              type="button"
              aria-pressed={aktivne}
              onClick={() => prepni({ od: o.od, do: o.do })}
              className={`rounded-full px-4 py-1.5 text-[0.94rem] whitespace-nowrap transition-colors pointer-coarse:py-2 ${aktivne ? "bg-antracit font-bold text-white" : "bg-white hover:bg-tyrkys"}`}
            >
              {o.nazov}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 sm:gap-4 lg:grid-cols-4">
        <Polozka nazov="Od" id={`${id}-od`}>
          <input id={`${id}-od`} type="date" key={parametre.od} defaultValue={parametre.od} onBlur={(e) => e.target.value && e.target.value !== parametre.od && prepni({ od: e.target.value })} className={`${pole} max-sm:px-2.5!`} />
        </Polozka>
        <Polozka nazov="Do" id={`${id}-do`}>
          <input id={`${id}-do`} type="date" key={parametre.do} defaultValue={parametre.do} onBlur={(e) => e.target.value && e.target.value !== parametre.do && prepni({ do: e.target.value })} className={`${pole} max-sm:px-2.5!`} />
        </Polozka>
        <Polozka nazov="Poradca" id={`${id}-p`}>
          <Vyber id={`${id}-p`} volby={poradcoviaSoMnou(ja)} hodnota={parametre.poradca} zmen={(poradca) => prepni({ poradca })} prazdna="Všetci poradcovia" prazdnaPole="Všetci" />
        </Polozka>
        {sOsobou && (
          <Polozka nazov="Klient v appke" id={`${id}-k`}>
            <Vyber id={`${id}-k`} volby={osoby} hodnota={parametre.osoba} zmen={(osoba) => prepni({ osoba })} prazdna="Všetci klienti" prazdnaPole="Všetci" />
          </Polozka>
        )}
      </div>
    </div>
  );
}
