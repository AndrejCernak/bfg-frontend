import type { Metadata } from "next";
import { Suspense } from "react";

import { TmavaStranka } from "@/components/tmava-stranka";
import { Formular } from "./formular";

export const metadata: Metadata = { title: "Prihlásenie" };

export default function Prihlasenie() {
  return (
    <TmavaStranka>
      <h1 className="text-[1.7rem] leading-tight font-bold tracking-[-0.02em]">Prihlásenie</h1>
      <p className="mt-1.5 mb-7 text-tlmena">Použite rovnaký e-mail a heslo ako v mobilnej appke.</p>
      <Suspense>
        <Formular />
      </Suspense>
    </TmavaStranka>
  );
}
