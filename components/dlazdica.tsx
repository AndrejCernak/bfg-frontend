import type { ComponentType, SVGProps } from "react";

const FARBY = {
  hovor: "bg-hovor-jemna text-hovor",
  email: "bg-email-jemna text-email",
  uloha: "bg-uloha-jemna text-uloha",
  spravy: "bg-spravy-jemna text-spravy",
  znacka: "bg-znacka-jemna text-znacka",
} as const;

export type Farba = keyof typeof FARBY;

export function farbaIkony(farba: Farba) {
  return FARBY[farba];
}

export function Dlazdica({
  ikona: Ikona,
  farba,
  hodnota,
  popis,
  doplnok,
}: {
  ikona: ComponentType<SVGProps<SVGSVGElement>>;
  farba: Farba;
  hodnota: string | number;
  popis: string;
  doplnok?: string;
}) {
  return (
    <div className="rounded-2xl border border-linka bg-karta p-5 sm:p-6">
      <span className={`inline-grid size-11 place-items-center rounded-xl ${FARBY[farba]}`}>
        <Ikona width={22} height={22} />
      </span>
      <p className="mt-4 font-serif text-4xl leading-none font-semibold tabular-nums">{hodnota}</p>
      <p className="mt-2 text-lg font-medium">{popis}</p>
      {doplnok && <p className="mt-0.5 text-tlmena">{doplnok}</p>}
    </div>
  );
}
