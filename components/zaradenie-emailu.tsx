"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";

import { priraditEmail, skrytEmail } from "@/app/actions";
import { hrefKlient } from "@/lib/cesty";
import { sklon } from "@/lib/datum";
import type { EmailDetail } from "@/lib/zoznamy";
import { useJa, useOkna } from "./okna";
import { odkaz, popisPola, tlacidlo } from "./ui";
import { Vyber } from "./vyber";

type Zapamatat = "" | "adresa" | "domena";

/** Ku komu e-mail patrí. Nezaradený sa tu priradí, zaradený sa dá presunúť. */
export function ZaradenieEmailu({ e }: { e: EmailDetail }) {
  const ja = useJa();
  const { oznam } = useOkna();
  const id = useId();
  const [caka, spusti] = useTransition();
  const [menit, setMenit] = useState(false);
  const [klient, setKlient] = useState(e.navrhId);
  const [zapamatat, setZapamatat] = useState<Zapamatat>(e.zapamatatDomenu ? "domena" : e.zapamatatAdresu ? "adresa" : "");
  const [chyba, setChyba] = useState("");

  const urob = (akcia: () => Promise<{ ok: true; data: unknown } | { ok: false; chyba: string }>, sprava: (d: unknown) => string) =>
    spusti(async () => {
      setChyba("");
      const v = await akcia();
      if (!v.ok) return setChyba(v.chyba);
      oznam(sprava(v.data));
      setMenit(false);
    });

  if (e.stav === "zaradeny" && !menit) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-karta border border-linka-silna px-5 py-4">
        <p className="min-w-0">
          <span className="text-tlmena">Klient </span>
          <Link href={hrefKlient(e.klientId)} className={odkaz}>
            {e.klient}
          </Link>
          {e.sposob && <span className="block text-sm text-tlmena">{e.sposob}</span>}
        </p>
        <button type="button" onClick={() => setMenit(true)} className={tlacidlo.male}>
          Zmeniť klienta
        </button>
      </div>
    );
  }

  if (e.stav === "skryty") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-karta bg-mata px-5 py-4">
        <p>E-mail je skrytý, nepatrí žiadnemu klientovi.</p>
        <button type="button" disabled={caka} onClick={() => urob(() => skrytEmail(e.id, false), () => "E-mail je znova medzi nezaradenými")} className={tlacidlo.vedlajsie}>
          Vrátiť medzi nezaradené
        </button>
      </div>
    );
  }

  const moznosti: { v: Zapamatat; text: string }[] = [
    ...(e.zapamatatDomenu ? [{ v: "domena" as const, text: `Všetko z domény ${e.zapamatatDomenu}` }] : []),
    ...(e.zapamatatAdresu ? [{ v: "adresa" as const, text: `Len z adresy ${e.od}` }] : []),
    { v: "" as const, text: "Nič, zaradiť len tento e-mail" },
  ];

  return (
    <section className="rounded-karta bg-mata p-4 sm:p-6">
      <h2 className="text-[1.15rem] font-bold tracking-[-0.015em]">{menit ? "Zmeniť klienta" : "Ku komu e-mail patrí?"}</h2>
      {e.navrh && !menit && (
        <p className="mt-1 text-[0.94rem] text-tlmena">
          AI si myslí, že je to <span className="font-bold text-atrament">{e.navrh}</span>, ale nie je si istá.
        </p>
      )}
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor={`${id}-k`} className={popisPola}>
            Klient
          </label>
          <Vyber id={`${id}-k`} volby={ja.klienti} hodnota={klient} zmen={setKlient} zastupne="Vyberte klienta" />
          <p className="mt-2 text-sm text-tlmena">
            Nie je v zozname?{" "}
            <Link href={`/klienti/novy?z=${encodeURIComponent(e.id)}`} className={`${odkaz} text-atrament`}>
              Pridať nového klienta
            </Link>
          </p>
        </div>
        {moznosti.length > 1 && (
          <fieldset>
            <legend className={popisPola}>Čo si zapamätať nabudúce</legend>
            <div className="space-y-1.5">
              {moznosti.map((m) => (
                <label key={m.v} className="flex cursor-pointer items-start gap-2.5 pointer-coarse:py-1.5">
                  <input type="radio" name={`${id}-z`} checked={zapamatat === m.v} onChange={() => setZapamatat(m.v)} className="mt-1 size-4.5 shrink-0 accent-petrol" />
                  <span className="min-w-0 wrap-anywhere">{m.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>
      {chyba && (
        <p role="alert" className="mt-4 font-bold text-varovanie">
          {chyba}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={caka || !klient}
          onClick={() =>
            urob(
              () => priraditEmail(e.id, klient, zapamatat),
              (d) => {
                const v = d as { klient_nazov: string; zaradene: number };
                const dalsie = v.zaradene ? ` a s ním ${v.zaradene} ${sklon(v.zaradene, "ďalší", "ďalšie", "ďalších")}` : "";
                return `Zaradené ku klientovi ${v.klient_nazov}${dalsie}`;
              },
            )
          }
          className={tlacidlo.hlavne}
        >
          {caka ? "Ukladám…" : "Zaradiť"}
        </button>
        {menit ? (
          <button type="button" onClick={() => setMenit(false)} className={`${tlacidlo.tiche} enabled:hover:bg-white`}>
            Nechať tak
          </button>
        ) : (
          <button type="button" disabled={caka} onClick={() => urob(() => skrytEmail(e.id, true), () => "E-mail je skrytý")} className={`${tlacidlo.tiche} enabled:hover:bg-white`}>
            Nepatrí klientovi, skryť
          </button>
        )}
      </div>
    </section>
  );
}
