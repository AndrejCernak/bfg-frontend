"use client";

import { Fragment, type KeyboardEvent, useId, useRef, useState } from "react";

import type { Volba } from "@/lib/ja";
import { normalizuj } from "@/lib/text";
import { IkonaHladat, IkonaHotovo, IkonaVpravo } from "./ikony";
import { pole } from "./ui";
import { rozbaleny, useUkotvenie } from "./ukotvenie";

/**
 * Jediný výber na webe, namiesto <select>, ktorý má v každom prehliadači iný vzhľad.
 * Dlhšie zoznamy sa dajú hľadať písaním (bez ohľadu na diakritiku), všetko ide aj klávesnicou.
 * Na dotykovom displeji sa najprv ukáže celý zoznam a klávesnica až po ťuknutí do poľa „Hľadať“ v ňom, inak by polovicu zakryla.
 */
export function Vyber({
  volby,
  hodnota,
  zmen,
  zastupne = "Vyberte",
  prazdna,
  prazdnaPole = prazdna,
  id,
  popis,
  disabled = false,
  oble = false,
  bezHladania = false,
}: {
  volby: (Volba & { skupina?: string })[];
  hodnota: string;
  zmen: (id: string) => void;
  zastupne?: string;
  /** Text voľby „nič“ (napr. „Bez klienta“). Bez neho je výber povinný. */
  prazdna?: string;
  /** Kratší text voľby „nič“ v samotnom poli (na mobile sú filtre úzke). */
  prazdnaPole?: string;
  id?: string;
  /** Názov pre čítačky, keď pole nemá viditeľný popis. */
  popis?: string;
  disabled?: boolean;
  /** Tvar ako pole hľadania (vo filtroch). */
  oble?: boolean;
  /** Krátky pevný zoznam, v ktorom netreba hľadať. */
  bezHladania?: boolean;
}) {
  const vlastneId = useId();
  const zoznamId = `${vlastneId}-zoznam`;
  const [otvorene, setOtvorene] = useState(false);
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const [dotyk, setDotyk] = useState(false);
  const obal = useRef<HTMLDivElement>(null);
  const zoznamRef = useRef<HTMLUListElement>(null);
  useUkotvenie(otvorene, obal, zoznamRef, "vlavo", text);

  const q = normalizuj(text.trim());
  const vsetky: typeof volby = prazdna ? [{ id: "", meno: prazdna }, ...volby] : volby;
  const vysledky = (q ? volby.filter((v) => normalizuj(v.meno).includes(q)) : vsetky).slice(0, 100);
  const vybrane = volby.find((v) => v.id === hodnota)?.meno ?? "";
  const bezPisania = bezHladania || dotyk;
  const hladanieVZozname = !bezHladania && dotyk && volby.length > 8;

  const ukaz = (i: number) => requestAnimationFrame(() => document.getElementById(`${vlastneId}-${i}`)?.scrollIntoView({ block: "nearest" }));
  const otvor = () => {
    if (disabled) return;
    const i = Math.max(0, vsetky.findIndex((v) => v.id === hodnota));
    setText("");
    setIndex(i);
    setOtvorene(true);
    ukaz(i);
  };
  const vyber = (v: Volba | undefined) => {
    if (v && v.id !== hodnota) zmen(v.id);
    setOtvorene(false);
  };
  const posun = (o: number) => {
    const i = Math.min(vysledky.length - 1, Math.max(0, index + o));
    setIndex(i);
    ukaz(i);
  };
  const pis = (t: string) => {
    setText(t);
    setIndex(0);
    setOtvorene(true);
  };
  const klaves = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (otvorene) posun(e.key === "ArrowDown" ? 1 : -1);
      else otvor();
    } else if (e.key === "Enter" && otvorene) {
      e.preventDefault();
      vyber(vysledky[index]);
    } else if (e.key === "Escape" && otvorene) {
      e.preventDefault(); // zavrie len zoznam, nie celé okno
      e.stopPropagation();
      setOtvorene(false);
    }
  };

  return (
    <div
      ref={obal}
      className="relative"
      onBlur={(e) => {
        if (!obal.current?.contains(e.relatedTarget)) setOtvorene(false);
      }}
    >
      <input
        id={id}
        role="combobox"
        aria-label={popis}
        aria-expanded={otvorene}
        aria-controls={otvorene ? zoznamId : undefined}
        aria-autocomplete={bezPisania ? "none" : "list"}
        aria-activedescendant={otvorene && vysledky[index] ? `${vlastneId}-${index}` : undefined}
        autoComplete="off"
        disabled={disabled}
        readOnly={bezPisania}
        value={otvorene && !bezPisania ? text : vybrane || prazdnaPole || ""}
        placeholder={otvorene ? vybrane || prazdnaPole || zastupne : zastupne}
        onPointerDown={(e) => setDotyk(e.pointerType === "touch")}
        onClick={() => {
          if (!otvorene) otvor();
          else if (bezPisania) setOtvorene(false);
        }}
        onChange={(e) => pis(e.target.value)}
        onKeyDown={(e) => {
          if (bezPisania && !otvorene && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            otvor();
          } else klaves(e);
        }}
        className={`${pole} truncate enabled:cursor-pointer ${oble ? "max-sm:pr-7! sm:pr-10!" : "pr-10!"} ${bezPisania ? "caret-transparent select-none" : ""} ${oble ? "rounded-full! py-2! max-sm:pl-3.5! max-sm:text-[16px]! sm:pl-4!" : ""}`}
      />
      <IkonaVpravo
        width={18}
        height={18}
        className={`pointer-events-none absolute top-1/2 ${oble ? "right-2.5 sm:right-3" : "right-3"} -translate-y-1/2 text-petrol transition-transform ${otvorene ? "-rotate-90" : "rotate-90"} ${disabled ? "opacity-40" : ""}`}
      />
      {otvorene && (
        <ul
          ref={zoznamRef}
          id={zoznamId}
          popover="manual"
          role="listbox"
          onMouseDown={(e) => e.preventDefault()} // pole ostane aktívne, zoznam sa nezavrie skôr, než sa vyberie
          className={rozbaleny}
        >
          {hladanieVZozname && (
            <li role="presentation" className="sticky -top-1 z-10 -mx-1 -mt-1 mb-1 border-b border-linka bg-white">
              <IkonaHladat width={18} height={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-tlmena" />
              <input
                aria-label="Hľadať v zozname"
                aria-controls={zoznamId}
                autoComplete="off"
                autoCorrect="off"
                enterKeyHint="done"
                placeholder="Hľadať"
                value={text}
                onMouseDown={(e) => e.stopPropagation()} // na rozdiel od zvyšku zoznamu sa má aktivovať
                onChange={(e) => pis(e.target.value)}
                onKeyDown={klaves}
                className="w-full bg-transparent py-3 pr-4 pl-11 text-base outline-none placeholder:text-tlmena"
              />
            </li>
          )}
          {vysledky.length === 0 && <li className="px-3 py-2 text-tlmena">Nič také tu nie je.</li>}
          {vysledky.map((v, i) => (
            <Fragment key={v.id || "-"}>
              {v.skupina && v.skupina !== vysledky[i - 1]?.skupina && (
                <li role="presentation" className="px-3 pt-2.5 pb-1 text-sm font-bold text-petrol">
                  {v.skupina}
                </li>
              )}
              <li
                id={`${vlastneId}-${i}`}
                role="option"
                aria-selected={v.id === hodnota}
                onClick={() => vyber(v)}
                onPointerMove={() => setIndex(i)}
                className={`flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2 pointer-coarse:py-3 ${i === index ? "bg-mata" : ""} ${v.id === hodnota ? "font-bold" : ""}`}
              >
                {v.meno}
                {v.id === hodnota && <IkonaHotovo width={18} height={18} className="shrink-0 text-petrol" />}
              </li>
            </Fragment>
          ))}
        </ul>
      )}
    </div>
  );
}
