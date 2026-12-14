import type { Metadata } from "next";
import { Suspense } from "react";

import { Logo } from "@/components/logo";
import { Formular } from "./formular";

export const metadata: Metadata = { title: "Prihlásenie" };

export default function Prihlasenie() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-papier px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <Logo />
        </div>
        <h1 className="text-[1.6rem] font-semibold tracking-tight">Prihlásenie</h1>
        <p className="mt-1 mb-7 text-tlmena">Prehľad klientov a všetkej komunikácie s nimi.</p>
        <Suspense>
          <Formular />
        </Suspense>
        <p className="mt-8 text-sm text-slaba">Prístup majú len používatelia, ktorým ho nastavil správca.</p>
      </div>
    </main>
  );
}
