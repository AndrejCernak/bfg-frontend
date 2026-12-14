"use client";

import { useState } from "react";

import type { Den, Odsek, Polozka, PolozkaEmail, PolozkaHovor, PolozkaSpravy, PolozkaUloha, Uloha } from "@/lib/klient";
import {
  IkonaAI,
  IkonaEmail,
  IkonaOdkaz,
  IkonaSpravy,
  IkonaSubor,
  IkonaTelefon,
  IkonaUloha,
  IkonaVpravo,
  IkonaZmeskany,
} from "./ikony";

type Filter = "vsetko" | "hovor" | "email" | "uloha" | "spravy";

const FILTRE: { id: Filter; text: string }[] = [
  { id: "vsetko", text: "Všetko" },
  { id: "hovor", text: "Hovory" },
  { id: "email", text: "E-maily" },
  { id: "uloha", text: "Úlohy" },
  { id: "spravy", text: "Správy" },
];

export function CasovaOs({
  dni,
  ulohy,
  pocty,
}: {
  dni: Den[];
  ulohy: Uloha[];
  pocty: Record<"hovor" | "email" | "uloha" | "spravy", number>;
}) {
  const [filter, setFilter] = useState<Filter>("vsetko");

  const vybrane =
    filter === "vsetko" || filter === "uloha"
      ? dni
      : dni
          .map((d) => ({ ...d, polozky: d.polozky.filter((p) => p.typ === filter) }))
          .filter((d) => d.polozky.length > 0);

  return (
    <section aria-labelledby="os-nadpis" className="mt-14">
      <h2 id="os-nadpis" className="font-serif text-2xl font-semibold">
        Časová os komunikácie
      </h2>
      <p className="mt-1 text-tlmena">Všetky hovory, e-maily, úlohy a správy s klientom, najnovšie hore.</p>

      <div role="tablist" aria-label="Čo zobraziť" className="mt-5 flex flex-wrap gap-2">
        {FILTRE.map((f) => {
          const pocet = f.id === "vsetko" ? null : pocty[f.id];
          const aktivny = filter === f.id;
          return (
            <button
              key={f.id}
              role="tab"
              type="button"
              aria-selected={aktivny}
              onClick={() => setFilter(f.id)}
              className={`plynulo rounded-full border px-4.5 py-2.5 font-medium ${
                aktivny
                  ? "border-znacka bg-znacka text-white"
                  : "border-linka-silna bg-karta text-atrament hover:border-znacka/50"
              }`}
            >
              {f.text}
              {pocet !== null && <span className={aktivny ? "text-white/80" : "text-tlmena"}> ({pocet})</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        {filter === "uloha" ? (
          ulohy.length === 0 ? (
            <Prazdne text="Z komunikácie s klientom zatiaľ nevznikla žiadna úloha." />
          ) : (
            <ul className="space-y-3">
              {ulohy.map((u) => (
                <li key={u.id} className="rounded-2xl border border-linka bg-karta p-4 sm:p-5">
                  <UlohaRiadok uloha={u} sozdrojom />
                </li>
              ))}
            </ul>
          )
        ) : vybrane.length === 0 ? (
          <Prazdne text="Zatiaľ tu nič nie je." />
        ) : (
          <ol className="space-y-10">
            {vybrane.map((d) => (
              <li key={d.kluc}>
                <h3 className="flex items-center gap-4 font-serif text-xl font-semibold">
                  {d.nadpis}
                  <span aria-hidden className="h-px flex-1 bg-linka" />
                </h3>
                <ol className="mt-4 space-y-4">
                  {d.polozky.map((p) => (
                    <li key={`${p.typ}-${p.id}`}>
                      <Karta polozka={p} />
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        )}
        {(filter === "vsetko" || filter === "spravy") && pocty.spravy > 0 && (
          <p className="mt-10 text-sm text-tlmena">
            Pri chate je vidno len počet správ. Ich obsah zostáva v aplikácii medzi klientom a poradcom.
          </p>
        )}
      </div>
    </section>
  );
}

function Prazdne({ text }: { text: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-linka-silna px-6 py-10 text-center text-lg text-tlmena">{text}</p>
  );
}

function Karta({ polozka }: { polozka: Polozka }) {
  switch (polozka.typ) {
    case "hovor":
      return <HovorKarta h={polozka} />;
    case "email":
      return <EmailKarta e={polozka} />;
    case "uloha":
      return <UlohaKarta u={polozka} />;
    case "spravy":
      return <SpravyKarta s={polozka} />;
  }
}

function Ramec({
  ikona,
  farba,
  stitok,
  meta,
  children,
}: {
  ikona: React.ReactNode;
  farba: string;
  stitok: string;
  meta: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <article className="flex gap-3.5 rounded-2xl border border-linka bg-karta p-4 sm:gap-5 sm:p-6">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${farba}`}>{ikona}</span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[0.95rem] text-tlmena">
          <span className="font-semibold text-atrament">{stitok}</span>
          {meta}
        </p>
        {children}
      </div>
    </article>
  );
}

const Bodka = () => <span aria-hidden>·</span>;

function HovorKarta({ h }: { h: PolozkaHovor }) {
  const [hlavny, ...ostatne] = h.odseky;
  const nadpis = h.tema ?? (h.zmeskany ? "Hovor sa nespojil" : "Hovor bez zápisu");
  return (
    <Ramec
      ikona={h.zmeskany ? <IkonaZmeskany width={22} height={22} /> : <IkonaTelefon width={22} height={22} />}
      farba={h.zmeskany ? "bg-papier text-tlmena" : "bg-hovor-jemna text-hovor"}
      stitok={h.konferencia ? "Konferenčný hovor" : "Hovor"}
      meta={
        <>
          <span>{h.cas}</span>
          {!h.zmeskany && (
            <>
              <Bodka />
              <span>{h.dlzka}</span>
            </>
          )}
          {h.ktoVolal && (
            <>
              <Bodka />
              <span>{h.ktoVolal}</span>
            </>
          )}
          {h.poradcovia.length > 0 && (
            <>
              <Bodka />
              <span>{h.poradcovia.join(", ")}</span>
            </>
          )}
        </>
      }
    >
      <h4 className="mt-1.5 text-xl leading-snug font-semibold">{nadpis}</h4>

      {hlavny ? (
        <>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-hovor-jemna px-2 py-0.5 text-sm font-medium text-hovor">
            <IkonaAI width={15} height={15} />
            Zhrnutie hovoru od AI
          </p>
          <OdsekView odsek={hlavny} />
          {ostatne.length > 0 && (
            <details className="group mt-3">
              <summary className="plynulo inline-flex cursor-pointer items-center gap-1.5 rounded-lg py-1.5 font-semibold text-hovor hover:underline">
                <IkonaVpravo width={18} height={18} className="sipka-details transition-transform" />
                <span className="group-open:hidden">Zobraziť celý zápis z hovoru</span>
                <span className="hidden group-open:inline">Skryť podrobnosti</span>
              </summary>
              <div className="mt-1 border-l-2 border-hovor-jemna pl-4">
                {ostatne.map((o, i) => (
                  <OdsekView key={i} odsek={o} />
                ))}
              </div>
            </details>
          )}
        </>
      ) : (
        <p className="mt-1.5 text-tlmena">
          {h.zmeskany
            ? "Druhá strana hovor neprijala."
            : h.aiStav === "Čaká"
              ? "AI zhrnutie sa ešte pripravuje."
              : h.aiStav === "Chyba"
                ? "AI zhrnutie sa nepodarilo vytvoriť."
                : "K tomuto hovoru nie je AI zhrnutie."}
        </p>
      )}

      <UlohyZoZdroja ulohy={h.ulohy} zdroj="hovoru" />
    </Ramec>
  );
}

function OdsekView({ odsek }: { odsek: Odsek }) {
  return (
    <div className="mt-3">
      {odsek.nadpis && <p className="font-semibold">{odsek.nadpis}</p>}
      {odsek.zoznam ? (
        <ul className="mt-1 list-disc space-y-1 pl-6 marker:text-tlmena">
          {odsek.riadky.map((r, i) => (
            <li key={i}>
              <TextSMenom text={r} />
            </li>
          ))}
        </ul>
      ) : (
        odsek.riadky.map((r, i) => (
          <p key={i} className={odsek.nadpis ? "" : "text-[1.02rem]"}>
            {r}
          </p>
        ))
      )}
    </div>
  );
}

/** „Lucia: pripraviť…“ → meno tučne. */
function TextSMenom({ text }: { text: string }) {
  const m = /^([^:]{2,30}):\s(.+)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      <strong className="font-semibold">{m[1]}:</strong> {m[2]}
    </>
  );
}

function EmailKarta({ e }: { e: PolozkaEmail }) {
  const dlhy = e.text.length > 420 || e.text.split("\n").length > 7;
  return (
    <Ramec
      ikona={<IkonaEmail width={22} height={22} />}
      farba="bg-email-jemna text-email"
      stitok="E-mail"
      meta={
        <>
          <span>{e.cas}</span>
          <Bodka />
          <span>od {e.od}</span>
          {e.poradcovia.length > 0 && (
            <>
              <Bodka />
              <span>{e.poradcovia.join(", ")}</span>
            </>
          )}
        </>
      }
    >
      <h4 className="mt-1.5 text-xl leading-snug font-semibold">{e.predmet}</h4>
      {dlhy ? (
        <details className="group mt-2">
          <summary className="cursor-pointer list-none">
            <p className="line-clamp-4 whitespace-pre-line group-open:hidden">{e.text}</p>
            <span className="mt-2 inline-flex items-center gap-1.5 py-1.5 font-semibold text-email hover:underline">
              <IkonaVpravo width={18} height={18} className="sipka-details transition-transform" />
              <span className="group-open:hidden">Zobraziť celý e-mail</span>
              <span className="hidden group-open:inline">Skryť e-mail</span>
            </span>
          </summary>
          <p className="mt-2 whitespace-pre-line">{e.text}</p>
        </details>
      ) : (
        <p className="mt-2 whitespace-pre-line">{e.text}</p>
      )}
      <UlohyZoZdroja ulohy={e.ulohy} zdroj="e-mailu" />
    </Ramec>
  );
}

function UlohaKarta({ u }: { u: PolozkaUloha }) {
  return (
    <Ramec
      ikona={<IkonaUloha width={22} height={22} />}
      farba="bg-uloha-jemna text-uloha"
      stitok="Úloha v Trelle"
      meta={<span>{u.cas}</span>}
    >
      <div className="mt-1.5">
        <UlohaRiadok uloha={u} />
      </div>
    </Ramec>
  );
}

function SpravyKarta({ s }: { s: PolozkaSpravy }) {
  const slovo = s.pocet === 1 ? "správa" : s.pocet <= 4 ? "správy" : "správ";
  return (
    <Ramec
      ikona={<IkonaSpravy width={22} height={22} />}
      farba="bg-spravy-jemna text-spravy"
      stitok="Správy v chate"
      meta={
        <>
          <span>posledná o {s.cas}</span>
          {s.poradcovia.length > 0 && (
            <>
              <Bodka />
              <span>{s.poradcovia.join(", ")}</span>
            </>
          )}
        </>
      }
    >
      <p className="mt-1.5 text-xl font-semibold">
        {s.pocet} {slovo}
      </p>
      <p className="text-tlmena">
        {s.odKlienta} od klienta, {s.odPoradcov} od poradcu
        {s.subory > 0 && (
          <span className="ml-2 inline-flex items-center gap-1">
            <IkonaSubor width={16} height={16} /> {s.subory} {s.subory === 1 ? "súbor" : s.subory <= 4 ? "súbory" : "súborov"}
          </span>
        )}
      </p>
    </Ramec>
  );
}

function UlohyZoZdroja({ ulohy, zdroj }: { ulohy: Uloha[]; zdroj: string }) {
  if (ulohy.length === 0) return null;
  return (
    <div className="mt-5 rounded-xl border border-uloha/20 bg-uloha-jemna/60 p-4">
      <p className="flex items-center gap-2 font-semibold text-uloha">
        <IkonaUloha width={18} height={18} />
        {ulohy.length === 1
          ? `Z tohto ${zdroj} vznikla úloha v Trelle`
          : ulohy.length <= 4
            ? `Z tohto ${zdroj} vznikli ${ulohy.length} úlohy v Trelle`
            : `Z tohto ${zdroj} vzniklo ${ulohy.length} úloh v Trelle`}
      </p>
      <ul className="mt-3 space-y-3">
        {ulohy.map((u) => (
          <li key={u.id} className="rounded-lg bg-karta p-3.5 sm:p-4">
            <UlohaRiadok uloha={u} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function UlohaRiadok({ uloha: u, sozdrojom = false }: { uloha: Uloha; sozdrojom?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-lg leading-snug font-semibold">{u.nazov}</p>
        <p className="mt-0.5 text-[0.95rem] text-tlmena">
          {u.riesitel ? (
            <>
              Rieši: <span className="text-atrament">{u.riesitel}</span>
            </>
          ) : (
            <span>Zatiaľ nepridelené</span>
          )}
          {u.termin && (
            <>
              {" · "}Termín:{" "}
              <span className="text-atrament">{u.termin}</span>
            </>
          )}
          {sozdrojom && u.zdroj && <> · {u.zdroj.popis}</>}
          {sozdrojom && <> · vytvorená {u.kedy}</>}
        </p>
      </div>
      {u.trello && (
        <a
          href={u.trello}
          target="_blank"
          rel="noopener noreferrer"
          className="plynulo inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-uloha/40 bg-karta px-4 py-2.5 font-semibold text-uloha hover:bg-uloha-jemna sm:self-auto"
        >
          Otvoriť v Trelle
          <IkonaOdkaz width={16} height={16} />
          <span className="sr-only">(otvorí sa v novom okne)</span>
        </a>
      )}
    </div>
  );
}
