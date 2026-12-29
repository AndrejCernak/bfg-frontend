import type { Diktat } from "@/lib/klient";

/** Čo poradca nadiktoval hneď po hovore: nahrávka a jej prepis. Úlohy z nej sú medzi úlohami z hovoru. */
export function Diktaty({ diktaty }: { diktaty: Diktat[] }) {
  if (diktaty.length === 0) return null;
  return (
    <section className="mt-10 sm:mt-12">
      <h2 className="text-[1.15rem] font-bold tracking-[-0.015em]">Nadiktované po hovore</h2>
      <p className="mt-0.5 mb-5 text-sm text-tlmena">Nápady poradcu. Úlohy z nich vytvorila AI.</p>
      <ul className="max-w-[68ch] space-y-4">
        {diktaty.map((d) => (
          <li key={d.id} className="rounded-karta border border-linka-silna p-4 sm:p-5">
            <p>
              <span className="font-bold">{d.poradca}</span>{" "}
              <span className="text-sm text-tlmena">
                · {d.cas} · {d.dlzka}
              </span>
            </p>
            {d.nahravka && <audio controls preload="none" src={d.nahravka} aria-label={`Nahrávka, ${d.poradca}`} className="mt-3 block w-full" />}
            {d.prepis ? (
              <p className="mt-3 leading-relaxed whitespace-pre-line">{d.prepis}</p>
            ) : (
              <p className="mt-3 text-tlmena">
                {d.stav === "Spracúva sa"
                  ? "Prepis sa ešte pripravuje. Skúste to o chvíľu znova."
                  : d.stav === "Bez reči"
                    ? "V nahrávke nebolo počuť reč."
                    : "Prepis sa nepodarilo vytvoriť, nahrávka je uložená."}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
