import type { Metadata } from "next";
import { Suspense } from "react";

import { IkonaZamok } from "@/components/ikony";
import { Logo } from "@/components/logo";
import { Formular } from "./formular";

export const metadata: Metadata = { title: "Prihlásenie" };

export default function Prihlasenie() {
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-10 flex justify-center">
          <Logo velky />
        </div>
        <div className="rounded-3xl border border-linka bg-karta p-8 shadow-[0_1px_2px_rgba(27,36,48,0.04),0_12px_32px_-12px_rgba(27,36,48,0.12)] sm:p-10">
          <h1 className="font-serif text-3xl font-semibold">Prihlásenie</h1>
          <p className="mt-2 mb-8 text-tlmena">Prehľad klientov a všetkej komunikácie s nimi.</p>
          <Suspense>
            <Formular />
          </Suspense>
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-tlmena">
          <IkonaZamok width={16} height={16} />
          Prístup len pre vedenie firmy
        </p>
      </div>
    </main>
  );
}
