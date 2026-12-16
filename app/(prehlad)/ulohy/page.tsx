import type { Metadata } from "next";
import { Suspense } from "react";

import { IkonaOdkaz } from "@/components/ikony";
import { Hlavicka, Nacitavanie, tlacidlo } from "@/components/ui";
import { ZoznamUloh } from "@/components/zoznam-uloh";
import { zapisCasu } from "@/lib/vykazy";
import { nacitajUlohy } from "@/lib/zoznamy";

export const metadata: Metadata = { title: "Úlohy" };

export default function UlohyStranka() {
  return (
    <Suspense fallback={<Nacitavanie riadky={10} />}>
      <Obsah />
    </Suspense>
  );
}

async function Obsah() {
  const [ulohy, zapis] = await Promise.all([nacitajUlohy(), zapisCasu()]);
  const trello = process.env.TRELLO_NASTENKA_URL;
  return (
    <>
      <Hlavicka
        nadpis="Úlohy"
        popis="Úlohy, ktoré z hovorov a e-mailov vytvoril AI asistent v Trelle. Stav úlohy vidíte priamo v Trelle."
        akcie={
          trello && (
            <a href={trello} target="_blank" rel="noreferrer" className={tlacidlo}>
              Nástenka v Trelle
              <IkonaOdkaz width={16} height={16} className="text-slaba" />
            </a>
          )
        }
      />
      <ZoznamUloh ulohy={ulohy} zapis={zapis} />
    </>
  );
}
