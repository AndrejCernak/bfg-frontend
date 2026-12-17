import type { KlientDetail, Uloha } from "@/lib/klient";
import { minutyHovoru, trvanie } from "@/lib/trvanie";
import type { ZapisInfo } from "@/lib/vykazy";
import { Sekcia, TrelloTlacidlo } from "./ui";
import { ZapisCasu } from "./zapis-casu";

type Zapis = ZapisInfo | null;

/** Bočný panel pri hovore či e-maile: úlohy, ktoré z neho vznikli v Trelle. */
export function UlohyZoZdroja({
  ulohy,
  zdroj,
  klientId,
  zapis,
}: {
  ulohy: Uloha[];
  zdroj: "hovoru" | "e-mailu";
  klientId: string;
  zapis: Zapis;
}) {
  return (
    <Sekcia nadpis={`Úlohy z tohto ${zdroj}`} pocet={ulohy.length}>
      {ulohy.length === 0 ? (
        <p className="border-t border-linka py-3 text-tlmena">Z tohto {zdroj} nevznikla žiadna úloha.</p>
      ) : (
        <ol className="border-t border-linka">
          {ulohy.map((u) => (
            <li key={u.id} className="border-b border-linka py-3.5">
              <p className="leading-snug font-medium">{u.nazov}</p>
              <dl className="mt-1.5 grid grid-cols-[4.5rem_1fr] gap-y-0.5 text-sm">
                <dt className="text-slaba">Rieši</dt>
                <dd className={u.riesitel ? "" : "text-tlmena"}>{u.riesitel ?? "Zatiaľ nepridelená"}</dd>
                {u.termin && (
                  <>
                    <dt className="text-slaba">Termín</dt>
                    <dd className="tabular-nums">{u.termin}</dd>
                  </>
                )}
                {!zapis && u.minuty > 0 && (
                  <>
                    <dt className="text-slaba">Čas</dt>
                    <dd className="tabular-nums">{trvanie(u.minuty)}</dd>
                  </>
                )}
              </dl>
              <div className="mt-2.5 flex flex-wrap items-start gap-2">
                {u.trello && <TrelloTlacidlo href={u.trello} popis="Otvoriť v Trelle" />}
                {zapis && (
                  <ZapisCasu
                    klient={klientId}
                    ciel={`uloha:${u.id}`}
                    zapis={zapis}
                    zapisane={u.minuty ? trvanie(u.minuty) : undefined}
                    navrh={u.riesitel}
                  />
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Sekcia>
  );
}

/**
 * Čas strávený nad e-mailom či hovorom: zápisy priamo k nemu aj k úlohám, ktoré z neho vznikli.
 * Pri hovore sa ráta aj samotný hovor.
 */
export function CasZaznamu({
  k,
  typ,
  id,
  ulohy,
  sekundyHovoru = 0,
  zapis,
  navrh,
}: {
  k: KlientDetail;
  typ: "email" | "hovor";
  id: string;
  ulohy: Uloha[];
  sekundyHovoru?: number;
  zapis: Zapis;
  /** Poradca, ktorý sa vedeniu predvolí (napr. ten, kto bol v hovore). */
  navrh?: string | null;
}) {
  const ulohyPodlaId = new Map(ulohy.map((u) => [u.id, u.nazov]));
  const zapisy = k.vykazy.filter((v) => v[typ] === id || ulohyPodlaId.has(v.uloha));
  const hovorMin = minutyHovoru(sekundyHovoru);
  const spolu = hovorMin + zapisy.reduce((s, v) => s + v.minuty, 0);

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h2 className="text-[1.05rem] font-semibold">Odpracovaný čas</h2>
        {spolu > 0 && <span className="font-semibold tabular-nums">{trvanie(spolu)}</span>}
      </div>
      <ul className="border-t border-linka">
        {hovorMin > 0 && (
          <li className="flex items-baseline justify-between gap-3 border-b border-linka py-2.5 text-[0.94rem]">
            <span>
              Samotný hovor <span className="text-sm text-slaba">(ráta sa sám)</span>
            </span>
            <span className="tabular-nums">{trvanie(hovorMin)}</span>
          </li>
        )}
        {zapisy.map((v) => (
          <li key={v.id} className="border-b border-linka py-2.5 text-[0.94rem]">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0">
                {v.poradca} <span className="text-sm text-slaba">· {v.den}</span>
              </span>
              <span className="tabular-nums">{v.trvanie}</span>
            </div>
            {v.uloha && <p className="text-sm text-tlmena">Úloha: {ulohyPodlaId.get(v.uloha)}</p>}
            {v.popis && <p className="text-sm text-tlmena">{v.popis}</p>}
          </li>
        ))}
        {hovorMin === 0 && zapisy.length === 0 && (
          <li className="border-b border-linka py-3 text-tlmena">
            {typ === "email" ? "Nad týmto e-mailom zatiaľ nikto nezapísal čas." : "K tomuto hovoru zatiaľ nikto nezapísal čas."}
          </li>
        )}
      </ul>
      {zapis && (
        <div className="mt-3">
          <ZapisCasu klient={k.id} ciel={`${typ}:${id}`} zapis={zapis} navrh={navrh} />
        </div>
      )}
    </section>
  );
}
