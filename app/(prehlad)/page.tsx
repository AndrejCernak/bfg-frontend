import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { IkonaOdkaz, IkonaVpravo } from "@/components/ikony";
import { Cisla, Hlavicka, Nacitavanie, Prazdne, Sekcia, Typ, tlacidlo, zoznam } from "@/components/ui";
import { dnesnyDatum } from "@/lib/datum";
import { nacitajPrehlad } from "@/lib/klient";
import { nacitajUlohy } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "Prehľad" };

export default function PrehladStranka() {
  return (
    <Suspense fallback={<Nacitavanie cisla riadky={8} />}>
      <Obsah />
    </Suspense>
  );
}

async function Obsah() {
  const [p, ulohy] = await Promise.all([nacitajPrehlad(), nacitajUlohy()]);
  const s = p.suhrn;
  const trello = process.env.TRELLO_NASTENKA_URL;

  return (
    <>
      <Hlavicka
        nadpis="Prehľad"
        popis={dnesnyDatum()}
        akcie={
          trello && (
            <a href={trello} target="_blank" rel="noreferrer" className={tlacidlo}>
              Nástenka úloh v Trelle
              <IkonaOdkaz width={16} height={16} className="text-slaba" />
            </a>
          )
        }
      />

      <p className="mb-2 text-sm text-slaba">Posledných 30 dní</p>
      <Cisla
        polozky={[
          { nazov: "Hovory s klientmi", hodnota: s.hovory, pozn: `${s.casNaHovoroch} spolu`, href: "/hovory" },
          { nazov: "E-maily od klientov", hodnota: s.emaily, href: "/emaily" },
          { nazov: "Úlohy v Trelle", hodnota: s.ulohy, href: "/ulohy" },
          { nazov: "Správy v chate", hodnota: s.spravy },
        ]}
      />

      <div className="mt-12 grid grid-cols-1 gap-12 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Sekcia nadpis="Posledné hovory a e-maily">
          {p.posledne.length === 0 ? (
            <Prazdne>Zatiaľ žiadna komunikácia.</Prazdne>
          ) : (
            <ul className={zoznam.obal}>
              {p.posledne.map((a, i) => {
                const obsah = (
                  <>
                    <span className="hidden text-[0.94rem] leading-snug tabular-nums xl:block">
                      {a.den}
                      <span className="block text-slaba">{a.cas}</span>
                    </span>
                    <span className="block min-w-0">
                      <span className={`block ${a.bezTemy ? "text-tlmena" : "font-medium"}`}>{a.nazov}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-tlmena">
                        <Typ typ={a.typ} />
                        <span>· {a.klient}</span>
                        <span className="xl:hidden">
                          · {a.den} {a.cas}
                        </span>
                        {a.pozn && <span className="xl:hidden">· {a.pozn}</span>}
                      </span>
                    </span>
                    <span className="hidden text-right text-[0.94rem] tabular-nums xl:block">{a.pozn}</span>
                    <span className="hidden xl:block">
                      {a.externy ? (
                        <IkonaOdkaz width={15} height={15} className="text-slaba" />
                      ) : (
                        <IkonaVpravo width={16} height={16} className="text-slaba" />
                      )}
                    </span>
                  </>
                );
                const trieda = `${zoznam.riadok} xl:grid-cols-[5.5rem_minmax(0,1fr)_auto_1rem]`;
                return (
                  <li key={i}>
                    {a.externy ? (
                      <a href={a.href} target="_blank" rel="noreferrer" className={trieda}>
                        {obsah}
                      </a>
                    ) : (
                      <Link href={a.href} className={trieda}>
                        {obsah}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Sekcia>

        <Sekcia nadpis="Nové úlohy v Trelle" akcia={{ nazov: "Všetky úlohy", href: "/ulohy" }}>
          {ulohy.length === 0 ? (
            <Prazdne>Zatiaľ žiadne úlohy.</Prazdne>
          ) : (
            <ul className="border-t border-linka">
              {ulohy.slice(0, 6).map((u) => (
                <li key={u.id} className="border-b border-linka py-3">
                  <p className="leading-snug font-medium">{u.nazov}</p>
                  <p className="mt-1 text-sm text-tlmena">
                    <Link href={u.klientHref} className="hover:underline hover:underline-offset-4">
                      {u.klient}
                    </Link>
                    {" · "}
                    {u.riesitel ? `rieši ${u.riesitel}` : <span className="text-slaba">nepridelená</span>}
                  </p>
                  {u.trello && (
                    <a
                      href={u.trello}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-sm text-znacka hover:underline hover:underline-offset-4"
                    >
                      Otvoriť v Trelle
                      <IkonaOdkaz width={13} height={13} />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Sekcia>
      </div>
    </>
  );
}
