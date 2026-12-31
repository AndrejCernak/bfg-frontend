import { minutyHovoru, trvanie } from "@/lib/trvanie";
import type { Uloha, ZapisNaZazname } from "@/lib/ulohy";
import { NovaUlohaTlacidlo, ZapisatCas } from "./okna";
import { Sekcia } from "./ui";
import { RiadkyUloh } from "./zoznam-uloh";

type Zdroj = { typ: "email" | "hovor"; id: string; nazov: string; klientId?: string; klient?: string; poradcaId?: string };

/** Bočný panel pri hovore či e-maile: úlohy, ktoré z neho vznikli, a pridanie ďalšej. */
export function UlohyZoZdroja({ ulohy, zdroj }: { ulohy: Uloha[]; zdroj: Zdroj }) {
  const coho = zdroj.typ === "hovor" ? "hovoru" : "e-mailu";
  return (
    <Sekcia
      nadpis={`Úlohy z ${coho}`}
      pocet={ulohy.length}
      akcia={
        <NovaUlohaTlacidlo vzhlad="male" navrh={{ klientId: zdroj.klientId, zdroj: zdroj.nazov, [zdroj.typ]: zdroj.id }}>
          Pridať
        </NovaUlohaTlacidlo>
      }
    >
      {ulohy.length === 0 ? (
        <p className="border-t border-linka py-3 text-tlmena">Z tohto {coho} zatiaľ nie je žiadna úloha.</p>
      ) : (
        <RiadkyUloh ulohy={ulohy} uzke bezKlienta={zdroj.typ === "email" || Boolean(zdroj.klientId)} />
      )}
    </Sekcia>
  );
}

/** Odpracovaný čas na hovore či e-maile vrátane úloh, ktoré z neho vznikli. */
export function CasZaznamu({ zdroj, zapisy, ulohy, sekundyHovoru = 0 }: { zdroj: Zdroj; zapisy: (ZapisNaZazname & { minuty?: number })[]; ulohy: Uloha[]; sekundyHovoru?: number }) {
  const hovor = minutyHovoru(sekundyHovoru);
  const naUlohach = ulohy.reduce((s, u) => s + u.minuty, 0);
  const prazdne = !hovor && !naUlohach && zapisy.length === 0;
  return (
    <Sekcia nadpis="Odpracovaný čas" akcia={zdroj.klientId ? <ZapisatCas ciel={zdroj} /> : undefined}>
      <ul className="border-t border-linka text-[0.94rem]">
        {hovor > 0 && (
          <li className="flex justify-between gap-4 border-b border-linka py-2.5">
            <span>
              Hovor <span className="text-tlmena">· ráta sa sám</span>
            </span>
            <span className="font-bold whitespace-nowrap">{trvanie(hovor)}</span>
          </li>
        )}
        {naUlohach > 0 && (
          <li className="flex justify-between gap-4 border-b border-linka py-2.5">
            <span>Na úlohách</span>
            <span className="font-bold whitespace-nowrap">{trvanie(naUlohach)}</span>
          </li>
        )}
        {zapisy.map((z) => (
          <li key={z.id} className="flex justify-between gap-4 border-b border-linka py-2.5">
            <span className="min-w-0">
              {z.poradca} <span className="text-tlmena">· {z.datum}</span>
              {z.popis && <span className="block text-tlmena">{z.popis}</span>}
            </span>
            <span className="font-bold whitespace-nowrap">{z.trvanie}</span>
          </li>
        ))}
        {prazdne && <li className="py-3 text-base text-tlmena">{zdroj.klientId ? "Zatiaľ nič zapísané." : "Čas sa dá zapísať, keď bude e-mail zaradený ku klientovi."}</li>}
      </ul>
    </Sekcia>
  );
}
