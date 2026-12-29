"use client";

import { useState, useTransition } from "react";

import type { ClenTimu } from "@/app/(prehlad)/nastavenia/page";
import { odpojitClaude, ulozitZodpovednost } from "@/app/actions";
import { useOkna } from "./okna";
import { pole, tlacidlo } from "./ui";

const nadpis = "text-[1.35rem] font-bold tracking-[-0.015em]";

/** Za čo ktorý poradca zodpovedá. Podľa toho AI prideľuje úlohy z e-mailov a hovorov. */
export function Tim({ poradcovia }: { poradcovia: ClenTimu[] }) {
  return (
    <section>
      <h2 className={nadpis}>Za čo kto zodpovedá</h2>
      <p className="mt-1 mb-4 max-w-[62ch] text-tlmena">
        Podľa toho AI prideľuje úlohy z e-mailov a hovorov. Komu tu nič nevyplníte, tomu AI úlohu nepridelí a ostane na rozdelenie.
      </p>
      <ul className="border-t border-linka">
        {poradcovia.map((p) => (
          <Clen key={p.id} p={p} />
        ))}
      </ul>
    </section>
  );
}

function Clen({ p }: { p: ClenTimu }) {
  const { oznam } = useOkna();
  const [text, setText] = useState(p.zodpovednost);
  const [chyba, setChyba] = useState("");
  const [caka, spusti] = useTransition();
  const zmenene = text.trim() !== p.zodpovednost.trim();
  return (
    <li className="border-b border-linka py-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          spusti(async () => {
            const v = await ulozitZodpovednost(p.id, text);
            setChyba(v.ok ? "" : v.chyba);
            if (v.ok) oznam(`Uložené: ${p.meno}`);
          });
        }}
        className="grid gap-x-8 gap-y-2 md:grid-cols-[14rem_minmax(0,1fr)]"
      >
        <label htmlFor={`z-${p.id}`}>
          <span className="block font-bold">{p.meno}</span>
          <span className="block text-sm wrap-anywhere text-tlmena">{p.email}</span>
        </label>
        <div>
          <textarea id={`z-${p.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={1000} className={pole} placeholder="Napríklad: účtovníctvo, DPH, komunikácia s daňovým úradom" />
          {(zmenene || chyba) && (
            <div className="mt-2 flex items-center gap-3">
              <button type="submit" disabled={caka} className={tlacidlo.male}>
                {caka ? "Ukladám…" : "Uložiť"}
              </button>
              {chyba && (
                <span role="alert" className="text-sm text-varovanie">
                  {chyba}
                </span>
              )}
            </div>
          )}
        </div>
      </form>
    </li>
  );
}

/** Adresa, ktorou sa prehľad pridá do Claude, a zoznam prepojení. */
export function PrepojenieClaude({ adresa, prepojenia }: { adresa: string; prepojenia: { aplikacia: string; naposledy: string }[] }) {
  const { oznam } = useOkna();
  const [caka, spusti] = useTransition();
  return (
    <section>
      <h2 className={nadpis}>Prepojenie s Claude</h2>
      <p className="mt-1 mb-4 max-w-[62ch] text-tlmena">
        V Claude potom napíšete napríklad „sprav report za január podľa klientov“ alebo „vytvor úlohu pre Daňový úrad, rieši Test Poradca“. Vie všetko, čo tento web: aj upraviť klientov a zodpovednosti a opraviť či zmazať zápis. Pred zmazaním sa vždy opýta.
      </p>
      <ol className="space-y-3">
        {[
          <>V Claude otvorte Customize, Connectors, kliknite na Add a zvoľte Add custom connector.</>,
          <>
            Vložte túto adresu:
            <span className="mt-2 flex flex-wrap items-center gap-2">
              <code className="rounded-xl bg-mata px-4 py-2 font-sans font-bold break-all">{adresa}</code>
              <button type="button" onClick={() => navigator.clipboard.writeText(adresa).then(() => oznam("Adresa je skopírovaná"))} className={tlacidlo.male}>
                Kopírovať
              </button>
            </span>
          </>,
          <>Prihláste sa rovnakým e-mailom a heslom ako sem a povoľte prístup.</>,
        ].map((krok, i) => (
          <li key={i} className="flex gap-3.5">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-antracit text-sm font-bold text-tyrkys">
              {i + 1}
            </span>
            <span className="min-w-0 pt-0.5">{krok}</span>
          </li>
        ))}
      </ol>
      {prepojenia.length > 0 && (
        <div className="mt-6 rounded-karta border border-linka-silna p-5">
          <ul className="space-y-1">
            {prepojenia.map((p) => (
              <li key={p.aplikacia}>
                <span className="font-bold">{p.aplikacia}</span> <span className="text-tlmena">· naposledy {p.naposledy}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={caka}
            onClick={() =>
              spusti(async () => {
                const v = await odpojitClaude();
                oznam(v.ok ? "Claude je odpojený" : v.chyba);
              })
            }
            className={`${tlacidlo.male} mt-3`}
          >
            Odpojiť
          </button>
        </div>
      )}
    </section>
  );
}
