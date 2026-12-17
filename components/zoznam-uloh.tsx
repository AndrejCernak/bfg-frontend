"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { sklon } from "@/lib/datum";
import type { ZapisInfo } from "@/lib/vykazy";
import { normalizuj } from "@/lib/text";
import { Hladanie, Panel, Pocet } from "./hladanie";
import { ZapisCasu } from "./zapis-casu";
import { Prazdne, TrelloTlacidlo, zoznam } from "./ui";

export type UlohaZobrazenie = {
  id: string;
  klientId: string;
  /** Zapísaný čas na úlohe, napr. „1 h 15 min“. */
  zapisane: string | null;
  nazov: string;
  den: string;
  riesitel: string | null;
  termin: string | null;
  trello: string | null;
  zdroj: { popis: string; href: string } | null;
  klient?: string;
  klientHref?: string;
};

const SKLIENTOM = "xl:grid-cols-[minmax(0,1fr)_11rem_10rem_6.5rem_6rem]";
const BEZKLIENTA = "xl:grid-cols-[minmax(0,1fr)_10rem_6.5rem_6rem]";

function Riesitel({ meno }: { meno: string | null }) {
  return meno ? <>{meno}</> : <span className="text-slaba">Nepridelená</span>;
}

/** Úlohy z Trella. S vyhľadávaním na stránke Úlohy, bez neho pri klientovi. */
export function ZoznamUloh({
  ulohy,
  sHladanim = true,
  zapis = null,
}: {
  ulohy: UlohaZobrazenie[];
  sHladanim?: boolean;
  /** Poradca si pri úlohe zapíše čas, vedenie ho zapíše za poradcu. */
  zapis?: ZapisInfo | null;
}) {
  const [hladat, setHladat] = useState("");
  const sKlientom = ulohy.some((u) => u.klient);
  const stlpce = sKlientom ? SKLIENTOM : BEZKLIENTA;
  const vysledok = useMemo(() => {
    const q = normalizuj(hladat.trim());
    if (!q) return ulohy;
    return ulohy.filter((u) => normalizuj(`${u.nazov} ${u.klient ?? ""} ${u.riesitel ?? "nepridelena"}`).includes(q));
  }, [ulohy, hladat]);

  return (
    <>
      {sHladanim && (
        <Panel>
          <Hladanie hodnota={hladat} zmen={setHladat} popis="Hľadať úlohu, klienta alebo riešiteľa" />
          <Pocet>
            {vysledok.length} {sklon(vysledok.length, "úloha", "úlohy", "úloh")}
          </Pocet>
        </Panel>
      )}
      <div className={zoznam.obal}>
        <div aria-hidden className={`${zoznam.hlavicka} ${stlpce}`}>
          <span>Úloha</span>
          {sKlientom && <span>Klient</span>}
          <span>Rieši</span>
          <span>Termín</span>
          <span />
        </div>
        {vysledok.length === 0 && (
          <Prazdne>{ulohy.length === 0 ? "Zatiaľ tu nie sú žiadne úlohy." : "Žiadna úloha nezodpovedá hľadaniu."}</Prazdne>
        )}
        <ul>
          {vysledok.map((u) => (
            <li key={u.id} className={`${zoznam.riadokStaticky} ${stlpce}`}>
              <div className="min-w-0">
                <p className="font-medium">{u.nazov}</p>
                <p className="mt-0.5 text-sm text-tlmena">
                  {u.zdroj ? (
                    <>
                      Z{" "}
                      <Link href={u.zdroj.href} className="text-znacka hover:underline hover:underline-offset-4">
                        {u.zdroj.popis}
                      </Link>
                    </>
                  ) : (
                    <>Vytvorená {u.den}</>
                  )}
                  {u.zapisane && !zapis && <> · zapísané {u.zapisane}</>}
                </p>
                {/* mobil: ostatné údaje pod názvom */}
                <p className="mt-0.5 text-sm text-tlmena xl:hidden">
                  {u.klient && <>{u.klient} · </>}
                  Rieši: <Riesitel meno={u.riesitel} />
                  {u.termin && <> · do {u.termin}</>}
                </p>
                {zapis && (
                  <div className="mt-2">
                    <ZapisCasu
                      klient={u.klientId}
                      ciel={`uloha:${u.id}`}
                      zapis={zapis}
                      zapisane={u.zapisane ?? undefined}
                      navrh={u.riesitel}
                    />
                  </div>
                )}
              </div>
              {sKlientom && (
                <div className="hidden truncate xl:block">
                  {u.klientHref ? (
                    <Link href={u.klientHref} className="hover:underline hover:underline-offset-4">
                      {u.klient}
                    </Link>
                  ) : (
                    u.klient
                  )}
                </div>
              )}
              <div className="hidden text-[0.94rem] xl:block">
                <Riesitel meno={u.riesitel} />
              </div>
              <div className="hidden text-[0.94rem] tabular-nums xl:block">{u.termin ?? <span className="text-slaba">–</span>}</div>
              <div className="mt-2 xl:mt-0 xl:text-right">{u.trello && <TrelloTlacidlo href={u.trello} />}</div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
