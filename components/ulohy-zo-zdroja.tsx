import type { Uloha } from "@/lib/klient";
import { Sekcia, TrelloTlacidlo } from "./ui";

/** Bočný panel pri hovore či e-maile: úlohy, ktoré z neho vznikli v Trelle. */
export function UlohyZoZdroja({ ulohy, zdroj }: { ulohy: Uloha[]; zdroj: "hovoru" | "e-mailu" }) {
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
              </dl>
              {u.trello && (
                <div className="mt-2.5">
                  <TrelloTlacidlo href={u.trello} popis="Otvoriť v Trelle" />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </Sekcia>
  );
}
