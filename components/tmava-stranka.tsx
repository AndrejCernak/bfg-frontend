import type { ReactNode } from "react";

import { Logo } from "./logo";

/** Tmavá stránka so symbolom značky: prihlásenie a povolenie prístupu pre Claude. */
export function TmavaStranka({ children, siroka = false }: { children: ReactNode; siroka?: boolean }) {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-antracit px-5 py-12">
      <svg aria-hidden viewBox="0 0 93 185" className="pointer-events-none absolute -right-16 bottom-[-12%] h-[115%] text-antracit-2 max-sm:hidden" fill="currentColor">
        <path d="M0 126.046V184.97L67.798 145.035V86.1104L0 126.046Z" />
        <path d="M24.5648 39.9354V98.8596L92.3384 58.9243V0L24.5648 39.9354Z" />
      </svg>
      <div className={`relative w-full max-w-md ${siroka ? "md:max-w-3xl" : ""}`}>
        <Logo svetle sirka={168} />
        <div className="mt-8 rounded-karta bg-white p-7 sm:p-9">{children}</div>
      </div>
    </main>
  );
}
