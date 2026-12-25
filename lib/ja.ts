import "server-only";

import { io } from "next/cache";
import { cache } from "react";

import { teraz } from "./datum";
import { nacitaj } from "./frappe";

export type Volba = { id: string; meno: string };

/** Prihlásený a zoznamy, ktoré potrebujú formuláre všade na webe. */
export type Ja = {
  email: string;
  meno: string;
  /** ID poradcu, ak ním prihlásený je. */
  poradca: string | null;
  vedenie: boolean;
  poradcovia: Volba[];
  klienti: Volba[];
  nezaradene: number;
  mojeUlohy: number;
  /** Dnešný dátum „RRRR-MM-DD“ v slovenskom čase. */
  dnes: string;
};

type Raw = Omit<Ja, "klienti" | "mojeUlohy" | "dnes"> & { firmy: { id: string; nazov: string }[]; moje_ulohy: number };

/** Kto je prihlásený. Raz za požiadavku, aj keď sa pýta viac komponentov. */
export const nacitajJa = cache(async (): Promise<Ja> => {
  const { firmy, moje_ulohy, ...r } = await nacitaj<Raw>("web_ja", { akcia: "ja" });
  return { ...r, klienti: firmy.map((f) => ({ id: f.id, meno: f.nazov })), mojeUlohy: moje_ulohy, dnes: await dnesIso() };
});

export async function dnesIso(): Promise<string> {
  await io();
  return teraz().toISOString().slice(0, 10);
}
