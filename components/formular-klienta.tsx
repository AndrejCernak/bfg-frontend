"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useId, useRef, useState, useTransition } from "react";

import { ulozitKlienta } from "@/app/actions";
import { hrefKlient } from "@/lib/cesty";
import { sklon } from "@/lib/datum";
import type { UdajeKlienta } from "@/lib/klient";
import { IkonaPlus, IkonaZavriet } from "./ikony";
import { useOkna } from "./okna";
import { pole, popisPola, tlacidlo } from "./ui";
import { Vyber } from "./vyber";

const DRUHY = [
  { typ: "E-mail", priklad: "jana@firma.sk" },
  { typ: "Doména", priklad: "firma.sk" },
  { typ: "IČO", priklad: "12345678" },
  { typ: "DIČ", priklad: "2020123456" },
  { typ: "Iné", priklad: "napr. číslo zmluvy" },
];

function Blok({ nadpis, popis, children }: { nadpis: string; popis: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-linka py-6 sm:py-7 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div>
        <h2 className="text-[1.1rem] font-bold tracking-[-0.015em]">{nadpis}</h2>
        <div className="mt-1 text-[0.94rem] text-tlmena">{popis}</div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Údaje klienta: názov, kontext pre AI, podľa čoho sa spozná e-mail a ľudia z mobilnej appky. */
export function FormularKlienta({ udaje }: { udaje: UdajeKlienta }) {
  const id = useId();
  const router = useRouter();
  const { oznam } = useOkna();
  const [caka, spusti] = useTransition();
  const [chyba, setChyba] = useState("");
  const [nazov, setNazov] = useState(udaje.nazov);
  const [kontext, setKontext] = useState(udaje.kontext);
  const dalsi = useRef(0);
  const [udajeRiadky, setRiadky] = useState(() =>
    (udaje.identifikatory.length ? udaje.identifikatory : [{ typ: "E-mail", hodnota: "" }]).map((r) => ({ ...r, kluc: `p${dalsi.current++}` })),
  );
  const [osoby, setOsoby] = useState(udaje.osoby);
  const zmenRiadok = (kluc: string, z: Partial<{ typ: string; hodnota: string }>) =>
    setRiadky((rr) => rr.map((r) => (r.kluc === kluc ? { ...r, ...z } : r)));

  const uloz = () => {
    setChyba("");
    spusti(async () => {
      const v = await ulozitKlienta({
        id: udaje.id,
        nazov,
        kontext,
        identifikatory: udajeRiadky.filter((r) => r.hodnota.trim()).map(({ typ, hodnota }) => ({ typ, hodnota })),
        osoby,
      });
      if (!v.ok) return setChyba(v.chyba);
      const n = v.data.zaradene;
      oznam(n ? `Uložené, ${sklon(n, "zaradil sa", "zaradili sa", "zaradilo sa")} ${n} ${sklon(n, "e-mail", "e-maily", "e-mailov")}` : "Klient je uložený");
      router.push(hrefKlient(v.data.id));
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        uloz();
      }}
      className="max-w-4xl"
    >
      <Blok nadpis="Klient" popis="Kto to je a čo preňho robíme. Kontext číta aj AI, keď z e-mailov pripravuje úlohy.">
        <div className="space-y-4">
          <div>
            <label htmlFor={`${id}-n`} className={popisPola}>
              Názov
            </label>
            <input id={`${id}-n`} value={nazov} onChange={(e) => setNazov(e.target.value)} maxLength={140} autoComplete="off" autoFocus={!udaje.id} className={pole} placeholder="Napríklad: Daňový úrad Bratislava" />
          </div>
          <div>
            <label htmlFor={`${id}-k`} className={popisPola}>
              Kontext
            </label>
            <textarea id={`${id}-k`} value={kontext} onChange={(e) => setKontext(e.target.value)} rows={5} maxLength={4000} className={pole} placeholder="Napríklad: Stavebná firma, robíme im účtovníctvo a mzdy. Komunikuje najmä konateľ Peter." />
          </div>
        </div>
      </Blok>

      <Blok
        nadpis="Podľa čoho sa spozná"
        popis={
          <>
            Rozhoduje odosielateľ: najprv presný e-mail, potom doména. IČO a ostatné údaje sa hľadajú v texte, len keď odosielateľa nepoznáme.
          </>
        }
      >
        <ul className="space-y-2">
          {udajeRiadky.map((r, i) => (
            <li key={r.kluc} className="flex gap-2">
              <div className="w-32 shrink-0">
                <Vyber popis="Druh údaja" volby={DRUHY.map((d) => ({ id: d.typ, meno: d.typ }))} hodnota={r.typ} zmen={(typ) => zmenRiadok(r.kluc, { typ })} bezHladania />
              </div>
              <input
                aria-label={`${r.typ} ${i + 1}`}
                value={r.hodnota}
                onChange={(e) => zmenRiadok(r.kluc, { hodnota: e.target.value })}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className={pole}
                placeholder={DRUHY.find((d) => d.typ === r.typ)?.priklad}
              />
              <button type="button" onClick={() => setRiadky((rr) => rr.filter((x) => x.kluc !== r.kluc))} aria-label="Odobrať údaj" className="shrink-0 rounded-full p-2.5 text-tlmena transition-colors hover:bg-mata hover:text-varovanie">
                <IkonaZavriet width={18} height={18} />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setRiadky((rr) => [...rr, { typ: rr.at(-1)?.typ ?? "E-mail", hodnota: "", kluc: `n${dalsi.current++}` }])}
          className={`${tlacidlo.male} mt-3`}
        >
          <IkonaPlus width={15} height={15} />
          Pridať ďalší údaj
        </button>
      </Blok>

      <Blok nadpis="Ľudia z mobilnej appky" popis="Hovory, správy a e-maily týchto ľudí patria k tomuto klientovi. V mobilnej appke sa nič nezmení.">
        {osoby.length > 0 && (
          <ul className="mb-3 space-y-2">
            {osoby.map((o) => {
              const c = udaje.ludia.find((l) => l.id === o);
              return (
                <li key={o} className="flex items-center justify-between gap-3 rounded-xl bg-mata py-2 pr-2 pl-4">
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{o}</span>
                    <span className="block truncate text-sm text-tlmena">
                      {c?.email || "bez e-mailu"}
                      {c?.firma && c.firma !== udaje.id && ` · teraz pri klientovi ${c.firma_nazov}`}
                    </span>
                  </span>
                  <button type="button" onClick={() => setOsoby(osoby.filter((x) => x !== o))} aria-label={`Odobrať: ${o}`} className="shrink-0 rounded-full p-2 text-tlmena transition-colors hover:bg-white hover:text-varovanie">
                    <IkonaZavriet width={18} height={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <Vyber
          volby={udaje.ludia
            .filter((l) => !osoby.includes(l.id))
            .map((l) => ({ id: l.id, meno: `${l.id}${l.firma && l.firma !== udaje.id && l.firma_nazov !== l.id ? ` (${l.firma_nazov})` : ""}` }))}
          hodnota=""
          zmen={(o) => o && setOsoby([...osoby, o])}
          zastupne="Pridať človeka z appky"
        />
      </Blok>

      {chyba && (
        <p role="alert" className="mb-5 font-bold text-varovanie">
          {chyba}
        </p>
      )}
      <div className="flex gap-2 border-t border-linka pt-6">
        <button type="submit" disabled={caka} className={tlacidlo.hlavne}>
          {caka ? "Ukladám…" : udaje.id ? "Uložiť zmeny" : "Pridať klienta"}
        </button>
        <Link href={udaje.id ? hrefKlient(udaje.id) : "/klienti"} className={`${tlacidlo.tiche} hover:bg-mata`}>
          Späť bez uloženia
        </Link>
      </div>
    </form>
  );
}
