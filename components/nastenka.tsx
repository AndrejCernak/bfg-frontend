"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";

import { upravitUlohu } from "@/app/actions";
import { sklon } from "@/lib/datum";
import { normalizuj } from "@/lib/text";
import type { StavUlohy, Uloha } from "@/lib/ulohy";
import { Hladanie } from "./hladanie";
import { IkonaHodiny, IkonaKalendar, IkonaPlus } from "./ikony";
import { useJa, useOkna } from "./okna";
import { StavUlohyMenu } from "./stav-ulohy";
import { Prazdne, Typ, tlacidlo } from "./ui";
import { RiadkyUloh } from "./zoznam-uloh";
import { Vyber } from "./vyber";

const STAVY: { stav: StavUlohy; nazov: string; href: string }[] = [
  { stav: "Aktívna", nazov: "Aktívne", href: "/ulohy" },
  { stav: "Dokončená", nazov: "Dokončené", href: "/ulohy?stav=dokoncene" },
  { stav: "Zrušená", nazov: "Zrušené", href: "/ulohy?stav=zrusene" },
];

const prepinac = (aktivne: boolean) =>
  `rounded-full px-4 py-1.5 text-[0.94rem] whitespace-nowrap transition-colors ${aktivne ? "bg-antracit font-bold text-white" : "text-tlmena hover:text-atrament"}`;

/** Úlohy ako nástenka (stĺpec = poradca) alebo zoznam. Karta sa dá presunúť myšou na iného poradcu. */
export function Nastenka({ ulohy: zoServera, stav }: { ulohy: Uloha[]; stav: StavUlohy }) {
  const ja = useJa();
  const okna = useOkna();
  const otvorit = useSearchParams().get("uloha");
  const [ulohy, presunOkamzite] = useOptimistic(zoServera, (stare, z: { id: string; riesitelId: string; riesitel: string }) =>
    stare.map((u) => (u.id === z.id ? { ...u, ...z } : u)),
  );
  const [, spusti] = useTransition();
  const [hladat, setHladat] = useState("");
  const [klient, setKlient] = useState("");
  const [moje, setMoje] = useState(false);
  const [vsetci, setVsetci] = useState(false);
  const [zobrazenie, setZobrazenie] = useState<"nastenka" | "zoznam">("nastenka");
  const [chyba, setChyba] = useState("");
  const [tahana, setTahana] = useState<string | null>(null);
  const [nad, setNad] = useState<string | null>(null);

  // Odkaz na konkrétnu úlohu: /ulohy?uloha=ULOHA-00012
  const otvorene = useRef<string | null>(null);
  useEffect(() => {
    if (!otvorit || otvorene.current === otvorit) return;
    otvorene.current = otvorit;
    okna.uloha(otvorit);
    const q = new URLSearchParams(window.location.search);
    q.delete("uloha");
    window.history.replaceState(null, "", `/ulohy${q.size ? `?${q}` : ""}`);
  }, [otvorit, okna]);

  const klienti = useMemo(() => {
    const m = new Map(zoServera.filter((u) => u.klientId).map((u) => [u.klientId, u.klient] as const));
    return [...m].map(([id, meno]) => ({ id, meno })).sort((a, b) => a.meno.localeCompare(b.meno, "sk"));
  }, [zoServera]);

  const q = normalizuj(hladat.trim());
  const vybrane = ulohy.filter(
    (u) =>
      (!klient || u.klientId === klient) &&
      (!moje || u.riesitelId === ja.poradca) &&
      (!q || normalizuj(`${u.nazov} ${u.klient} ${u.riesitel} ${u.popis}`).includes(q)),
  );

  const presun = (id: string, riesitelId: string) => {
    const u = ulohy.find((x) => x.id === id);
    if (!u || u.riesitelId === riesitelId) return;
    setChyba("");
    const meno = ja.poradcovia.find((p) => p.id === riesitelId)?.meno ?? "";
    spusti(async () => {
      presunOkamzite({ id, riesitelId, riesitel: meno });
      const v = await upravitUlohu(id, { riesitel: riesitelId });
      if (!v.ok) setChyba(v.chyba);
    });
  };

  // Prihlásený poradca je hneď za stĺpcom na rozdelenie. Bez úloh sa stĺpce skryjú, kým ich niekto nezobrazí.
  const poradcovia = [...ja.poradcovia].sort((a, b) => Number(b.id === ja.poradca) - Number(a.id === ja.poradca));
  const sUlohami = new Set(ulohy.map((u) => u.riesitelId));
  const stlpce = [
    { id: "", meno: "Na rozdelenie" },
    ...poradcovia.filter((p) => (moje ? p.id === ja.poradca : vsetci || p.id === ja.poradca || sUlohami.has(p.id))),
  ].filter((s) => !moje || s.id);
  const skryti = moje ? 0 : ja.poradcovia.length - (stlpce.length - 1);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <nav aria-label="Stav úloh" className="flex rounded-full bg-mata p-1">
          {STAVY.map((s) => (
            <Link key={s.stav} href={s.href} aria-current={s.stav === stav ? "page" : undefined} className={prepinac(s.stav === stav)}>
              {s.nazov}
            </Link>
          ))}
        </nav>
        <Hladanie hodnota={hladat} zmen={setHladat} popis="Hľadať úlohu" sirka="sm:w-44" />
        <div className="w-full sm:w-52">
          <Vyber volby={klienti} hodnota={klient} zmen={setKlient} popis="Klient" prazdna="Všetci klienti" oble />
        </div>
        {ja.poradca && (
          <button type="button" aria-pressed={moje} onClick={() => setMoje(!moje)} className={moje ? `${tlacidlo.vedlajsie} border-antracit! bg-antracit! text-white!` : tlacidlo.vedlajsie}>
            Len moje
          </button>
        )}
        {stav === "Aktívna" && (
          <div role="group" aria-label="Zobrazenie" className="ml-auto hidden rounded-full bg-mata p-1 md:flex">
            <button type="button" aria-pressed={zobrazenie === "nastenka"} onClick={() => setZobrazenie("nastenka")} className={prepinac(zobrazenie === "nastenka")}>
              Nástenka
            </button>
            <button type="button" aria-pressed={zobrazenie === "zoznam"} onClick={() => setZobrazenie("zoznam")} className={prepinac(zobrazenie === "zoznam")}>
              Zoznam
            </button>
          </div>
        )}
      </div>

      {chyba && (
        <p role="alert" className="mb-4 font-bold text-varovanie">
          {chyba}
        </p>
      )}

      {stav !== "Aktívna" || zobrazenie === "zoznam" ? (
        vybrane.length === 0 ? (
          <div className="border-t border-linka">
            <Prazdne>{ulohy.length ? "Žiadna úloha nezodpovedá filtru." : "Zatiaľ tu nič nie je."}</Prazdne>
          </div>
        ) : (
          <RiadkyUloh ulohy={vybrane} />
        )
      ) : (
        <>
          <div className="-mx-5 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:snap-none sm:px-8 lg:-mx-10 lg:px-10">
            {stlpce.map((s) => {
              const karty = vybrane.filter((u) => u.riesitelId === s.id);
              const ciel = nad === s.id && tahana !== null;
              return (
                <section
                  key={s.id || "-"}
                  aria-label={s.meno}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setNad(s.id);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setNad((n) => (n === s.id ? null : n));
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain");
                    setNad(null);
                    setTahana(null);
                    presun(id, s.id);
                  }}
                  className={`w-[82vw] max-w-[19rem] shrink-0 snap-center rounded-karta p-2.5 ring-2 transition-colors sm:w-[19rem] ${
                    ciel ? "bg-mata-2 ring-tyrkys" : `ring-transparent ${s.id ? "bg-mata" : "bg-antracit"}`
                  }`}
                >
                  <div className={`flex items-center justify-between gap-2 px-2 pt-1 pb-2.5 ${s.id || ciel ? "" : "text-white"}`}>
                    <h2 className="truncate font-bold">
                      {s.meno}
                      {s.id && s.id === ja.poradca && <span className="font-normal text-tlmena"> (ja)</span>}
                    </h2>
                    <span className="flex items-center gap-1.5">
                      <span className={`text-sm ${s.id || ciel ? "text-tlmena" : "text-sivy"}`}>{karty.length}</span>
                      <button
                        type="button"
                        onClick={() => okna.novaUloha({ riesitelId: s.id, klientId: klient || undefined })}
                        aria-label={`Nová úloha: ${s.meno}`}
                        className={`rounded-full p-1 transition-colors ${s.id || ciel ? "text-petrol hover:bg-white" : "text-tyrkys hover:bg-antracit-3"}`}
                      >
                        <IkonaPlus width={18} height={18} />
                      </button>
                    </span>
                  </div>
                  <ul className="min-h-16 space-y-2">
                    {karty.map((u) => (
                      <li key={u.id}>
                        <Karta
                          u={u}
                          tahana={tahana === u.id}
                          otvor={() => okna.uloha(u.id)}
                          zapis={() => okna.zapisCasu({ typ: "uloha", id: u.id, nazov: u.nazov, klientId: u.klientId, klient: u.klient || undefined, poradcaId: u.riesitelId })}
                          zacni={() => setTahana(u.id)}
                          skonci={() => {
                            setTahana(null);
                            setNad(null);
                          }}
                        />
                      </li>
                    ))}
                    {karty.length === 0 && (
                      <li className={`px-2 py-3 text-sm ${s.id || ciel ? "text-tlmena" : "text-sivy"}`}>{s.id ? "Žiadna aktívna úloha." : "Všetko je rozdelené."}</li>
                    )}
                  </ul>
                </section>
              );
            })}
            {(skryti > 0 || vsetci) && !moje && (
              <button type="button" onClick={() => setVsetci(!vsetci)} className={`${tlacidlo.tiche} mt-1 shrink-0`}>
                {vsetci ? "Skryť poradcov bez úloh" : `Zobraziť aj ${skryti} ${sklon(skryti, "poradcu", "poradcov", "poradcov")} bez úloh`}
              </button>
            )}
          </div>
          <p className="mt-2 hidden text-sm text-tlmena sm:block">Kartu môžete myšou presunúť na iného poradcu, kliknutím ju otvoríte. Stav zmeníte priamo na karte.</p>
        </>
      )}
    </>
  );
}

function Karta({ u, tahana, otvor, zapis, zacni, skonci }: { u: Uloha; tahana: boolean; otvor: () => void; zapis: () => void; zacni: () => void; skonci: () => void }) {
  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", u.id);
        e.dataTransfer.effectAllowed = "move";
        zacni();
      }}
      onDragEnd={skonci}
      className={`relative rounded-xl border border-white bg-white p-3.5 shadow-[0_1px_3px_rgb(11_26_29/0.1)] transition-[border-color,opacity] hover:border-petrol sm:cursor-grab ${tahana ? "opacity-40" : ""}`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm text-petrol">{u.klient || <span className="text-tlmena">Bez klienta</span>}</p>
        {/* Nad tlačidlom, ktoré otvára celú kartu. */}
        <div className="relative z-10 -mt-1 -mr-1 shrink-0">
          <StavUlohyMenu u={u} />
        </div>
      </div>
      <h3 className="leading-snug font-bold">
        {/* Celá karta je klikateľná cez toto tlačidlo. */}
        <button type="button" onClick={otvor} className="text-left after:absolute after:inset-0 after:rounded-xl">
          {u.nazov}
        </button>
      </h3>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-tlmena">
        {u.zdroj && <Typ typ={u.zdroj.typ} />}
        {u.terminText && (
          <span className={`inline-flex items-center gap-1 whitespace-nowrap ${u.poTermine ? "font-bold text-varovanie" : ""}`}>
            <IkonaKalendar width={15} height={15} />
            {u.terminText}
          </span>
        )}
        <button
          type="button"
          onClick={zapis}
          aria-label={`Zapísať čas: ${u.nazov}`}
          title="Zapísať čas"
          className="relative ml-auto inline-flex items-center gap-1 rounded-full bg-mata px-2.5 py-1 whitespace-nowrap text-atrament transition-colors hover:bg-tyrkys"
        >
          <IkonaHodiny width={15} height={15} />
          {u.cas || "Čas"}
        </button>
      </div>
    </article>
  );
}
