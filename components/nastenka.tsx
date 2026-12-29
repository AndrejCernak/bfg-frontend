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
import { Posuvne } from "./posuvne";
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
  `rounded-full px-4 py-1.5 text-center text-[0.94rem] whitespace-nowrap transition-colors pointer-coarse:py-2 max-sm:flex-1 max-sm:px-2 ${aktivne ? "bg-antracit font-bold text-white" : "text-tlmena hover:text-atrament"}`;

/**
 * Úlohy ako nástenka (stĺpec = poradca) alebo zoznam. Karta sa dá presunúť myšou na iného poradcu.
 * Na mobile je vidieť jeden stĺpec na celú šírku a medzi stĺpcami sa prepína hore.
 */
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
  const [naMobile, setNaMobile] = useState(ja.poradca ?? ""); // ktorý stĺpec je vidieť na mobile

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
  const vStlpci = (id: string) => vybrane.filter((u) => u.riesitelId === id);
  // Pri hľadaní sa na mobile ukážu všetky stĺpce, v ktorých sa niečo našlo.
  const vidnoNaMobile = (id: string) => (q ? vStlpci(id).length > 0 : id === naMobile);
  const skryti = moje ? 0 : ja.poradcovia.length - (stlpce.length - 1);

  return (
    <>
      <div className="mb-4 grid grid-cols-[1.1fr_1fr] gap-2.5 sm:mb-5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
        <nav aria-label="Stav úloh" className="flex rounded-full bg-mata p-1 max-sm:col-span-2">
          {STAVY.map((s) => (
            <Link key={s.stav} href={s.href} aria-current={s.stav === stav ? "page" : undefined} className={prepinac(s.stav === stav)}>
              {s.nazov}
            </Link>
          ))}
        </nav>
        <Hladanie hodnota={hladat} zmen={setHladat} popis="Hľadať úlohu" sirka="sm:w-44" />
        <div className="min-w-0 sm:w-52">
          <Vyber volby={klienti} hodnota={klient} zmen={setKlient} popis="Klient" prazdna="Všetci klienti" prazdnaPole="Klient: všetci" oble />
        </div>
        {ja.poradca && (
          <button type="button" aria-pressed={moje} onClick={() => setMoje(!moje)} className={`${tlacidlo.vedlajsie} max-sm:col-span-2 ${stav === "Aktívna" ? "max-sm:hidden" : ""} ${moje ? "border-antracit! bg-antracit! text-white!" : ""}`}>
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
          {!q && (
            <Posuvne vybrane={naMobile} role="group" aria-label="Koho úlohy" className="mb-3 gap-2 sm:hidden">
              {(ja.poradca ? [...stlpce].sort((a, b) => Number(b.id === ja.poradca) - Number(a.id === ja.poradca)) : stlpce).map((s) => (
                <button
                  key={s.id || "-"}
                  type="button"
                  aria-pressed={s.id === naMobile}
                  onClick={() => setNaMobile(s.id)}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-[0.94rem] whitespace-nowrap ${s.id === naMobile ? "border-antracit bg-antracit font-bold text-white" : "border-linka-silna"}`}
                >
                  {s.id && s.id === ja.poradca ? "Moje" : s.meno}
                  <span className={`ml-1.5 font-normal ${s.id === naMobile ? "text-tyrkys" : "text-tlmena"}`}>{vStlpci(s.id).length}</span>
                </button>
              ))}
            </Posuvne>
          )}
          {q && vybrane.length === 0 && <p className="border-t border-linka py-10 text-center text-tlmena sm:hidden">Žiadna úloha nezodpovedá hľadaniu.</p>}
          <div className="flex items-start gap-4 max-sm:flex-col max-sm:gap-6 sm:-mx-8 sm:overflow-x-auto sm:px-8 sm:pb-4 lg:-mx-10 lg:px-10">
            {stlpce.map((s) => {
              const karty = vStlpci(s.id);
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
                  className={`w-full shrink-0 rounded-karta ring-2 transition-colors max-sm:bg-transparent! sm:w-[19rem] sm:p-2.5 ${vidnoNaMobile(s.id) ? "" : "max-sm:hidden"} ${
                    ciel ? "bg-mata-2 ring-tyrkys" : `ring-transparent ${s.id ? "bg-mata" : "bg-antracit"}`
                  }`}
                >
                  <div className={`flex items-center justify-between gap-2 pb-2.5 sm:px-2 sm:pt-1 ${q ? "" : "max-sm:hidden"} ${s.id || ciel ? "" : "sm:text-white"}`}>
                    <h2 className="truncate font-bold">
                      {s.meno}
                      {s.id && s.id === ja.poradca && <span className="font-normal text-tlmena"> (ja)</span>}
                    </h2>
                    <span className="flex items-center gap-1.5">
                      <span className={`text-sm text-tlmena ${s.id || ciel ? "" : "sm:text-sivy"}`}>{karty.length}</span>
                      <button
                        type="button"
                        onClick={() => okna.novaUloha({ riesitelId: s.id, klientId: klient || undefined })}
                        aria-label={`Nová úloha: ${s.meno}`}
                        className={`rounded-full p-1 transition-colors max-sm:hidden ${s.id || ciel ? "text-petrol hover:bg-white" : "text-tyrkys hover:bg-antracit-3"}`}
                      >
                        <IkonaPlus width={18} height={18} />
                      </button>
                    </span>
                  </div>
                  <ul className="min-h-16 space-y-2.5 sm:space-y-2">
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
                      <li className={`text-tlmena max-sm:border-y max-sm:border-linka max-sm:py-10 max-sm:text-center sm:px-2 sm:py-3 sm:text-sm ${s.id || ciel ? "" : "sm:text-sivy"}`}>{s.id ? "Žiadna aktívna úloha." : "Všetko je rozdelené."}</li>
                    )}
                  </ul>
                </section>
              );
            })}
            {(skryti > 0 || vsetci) && !moje && (
              <button type="button" onClick={() => setVsetci(!vsetci)} className={`${tlacidlo.tiche} mt-1 shrink-0 max-sm:hidden`}>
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
      className={`relative rounded-xl border border-linka-silna bg-white p-4 transition-[border-color,opacity] hover:border-petrol active:bg-mata/60 max-sm:[-webkit-user-drag:none] sm:cursor-grab sm:border-white sm:p-3.5 sm:shadow-[0_1px_3px_rgb(11_26_29/0.1)] ${tahana ? "opacity-40" : ""}`}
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
          className="relative ml-auto inline-flex items-center gap-1 rounded-full bg-mata px-2.5 py-1 whitespace-nowrap text-atrament transition-colors before:absolute before:-inset-2 hover:bg-tyrkys active:bg-tyrkys pointer-coarse:px-3 pointer-coarse:py-1.5"
        >
          <IkonaHodiny width={15} height={15} />
          {u.cas || "Čas"}
        </button>
      </div>
    </article>
  );
}
