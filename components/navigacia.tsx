"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense, useState } from "react";

import { dekoduj } from "@/lib/cesty";
import { IkonaEmail, IkonaHodiny, IkonaKlienti, IkonaNastavenia, IkonaPlus, IkonaPrehlad, IkonaReport, IkonaTelefon, IkonaUloha, IkonaViac, IkonaVon, IkonaVpravo } from "./ikony";
import { Okno } from "./okno";
import { useJa, useOkna } from "./okna";

const SEKCIE = [
  { href: "/", nazov: "Prehľad", Ikona: IkonaPrehlad },
  { href: "/ulohy", nazov: "Úlohy", Ikona: IkonaUloha },
  { href: "/klienti", nazov: "Klienti", Ikona: IkonaKlienti },
  { href: "/emaily", nazov: "E-maily", Ikona: IkonaEmail },
  { href: "/hovory", nazov: "Hovory", Ikona: IkonaTelefon },
  { href: "/vykazy", nazov: "Výkazy času", Ikona: IkonaHodiny },
  { href: "/reporty", nazov: "Reporty", Ikona: IkonaReport },
  { href: "/nastavenia", nazov: "Nastavenia", Ikona: IkonaNastavenia },
] as const;

function jeAktivna(href: string, cesta: string) {
  if (href === "/") return cesta === "/";
  if (href === "/klienti") return cesta.startsWith("/klient");
  if (href === "/emaily") return cesta.startsWith("/email");
  return cesta.startsWith(href);
}

/** Číslo pri položke menu: moje aktívne úlohy a e-maily, ktoré treba zaradiť. */
function Pocet({ href, className = "ml-auto" }: { href: string; className?: string }) {
  const ja = useJa();
  const n = href === "/ulohy" ? ja.mojeUlohy : href === "/emaily" ? ja.nezaradene : 0;
  if (!n) return null;
  const popis = href === "/ulohy" ? "mojich aktívnych úloh" : "nezaradených e-mailov";
  return (
    <span className={`${className} min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold ${href === "/emaily" ? "bg-tyrkys text-antracit" : "bg-antracit-3 text-svetly"}`}>
      {n}
      <span className="sr-only"> {popis}</span>
    </span>
  );
}

/** Bočné menu na počítači. */
export function MenuBocne() {
  return <MenuBocneObsah cesta={usePathname()} sPoctami />;
}

export function MenuBocneObsah({ cesta, sPoctami = false }: { cesta: string; sPoctami?: boolean }) {
  return (
    <nav aria-label="Hlavné menu" className="space-y-1">
      {SEKCIE.map(({ href, nazov, Ikona }) => {
        const aktivna = jeAktivna(href, cesta);
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktivna ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
              aktivna ? "bg-antracit-3 font-bold text-white" : "text-sivy hover:bg-antracit-2 hover:text-white"
            }`}
          >
            <Ikona width={19} height={19} className={aktivna ? "text-tyrkys" : ""} />
            {nazov}
            {sPoctami && (href === "/ulohy" || href === "/emaily") && (
              <Suspense fallback={null}>
                <Pocet href={href} />
              </Suspense>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

// ---------- Mobil: menu pri spodnom okraji ----------

/** V lište sú tri najpoužívanejšie stránky, ostatné sú pod „Viac“. */
const V_LISTE = ["/", "/ulohy", "/klienti"];
const VIAC = SEKCIE.filter((s) => !V_LISTE.includes(s.href));

const polozkaListy = "relative flex flex-col items-center gap-1 pt-2 pb-1.5 text-[0.7rem] leading-none transition-colors";

export function MenuDole() {
  return <MenuDoleObsah cesta={usePathname()} sPoctami />;
}

export function MenuDoleObsah({ cesta, sPoctami = false }: { cesta: string; sPoctami?: boolean }) {
  const [otvorene, setOtvorene] = useState<"viac" | "pridat" | null>(null);
  const zavri = () => setOtvorene(null);
  const vViac = VIAC.some((s) => jeAktivna(s.href, cesta));

  const odkaz = (href: string) => {
    const { nazov, Ikona } = SEKCIE.find((s) => s.href === href)!;
    const aktivna = jeAktivna(href, cesta);
    return (
      <Link href={href} aria-current={aktivna ? "page" : undefined} className={`${polozkaListy} ${aktivna ? "font-bold text-white" : "text-sivy"}`}>
        <Ikona width={23} height={23} className={aktivna ? "text-tyrkys" : ""} />
        {nazov}
        {sPoctami && href === "/ulohy" && (
          <Suspense fallback={null}>
            <Pocet href={href} className="absolute top-0.5 left-[calc(50%+0.35rem)]" />
          </Suspense>
        )}
      </Link>
    );
  };

  return (
    <>
      <nav aria-label="Hlavné menu" className="fixed inset-x-0 bottom-0 z-20 border-t border-antracit-3 bg-antracit pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {odkaz("/")}
          {odkaz("/ulohy")}
          <button type="button" onClick={() => setOtvorene("pridat")} aria-label="Pridať úlohu, čas alebo klienta" aria-haspopup="dialog" className="grid place-items-center">
            <span className="grid size-11 place-items-center rounded-full bg-tyrkys text-antracit transition-transform active:scale-95">
              <IkonaPlus width={24} height={24} strokeWidth={2.2} />
            </span>
          </button>
          {odkaz("/klienti")}
          <button type="button" onClick={() => setOtvorene("viac")} aria-haspopup="dialog" className={`${polozkaListy} ${vViac ? "font-bold text-white" : "text-sivy"}`}>
            <IkonaViac width={23} height={23} className={vViac ? "text-tyrkys" : ""} />
            Viac
            {sPoctami && (
              <Suspense fallback={null}>
                <Pocet href="/emaily" className="absolute top-0.5 left-[calc(50%+0.35rem)]" />
              </Suspense>
            )}
          </button>
        </div>
      </nav>
      {otvorene === "viac" && <OknoViac cesta={cesta} zavri={zavri} />}
      {otvorene === "pridat" && <OknoPridat cesta={cesta} zavri={zavri} />}
    </>
  );
}

const riadokOkna = "flex w-full items-center gap-4 rounded-xl px-3 py-3.5 text-left transition-colors active:bg-mata-2";

function OknoViac({ cesta, zavri }: { cesta: string; zavri: () => void }) {
  const ja = useJa();
  return (
    <Okno nadtitulok={ja.poradca ? (ja.vedenie ? "Poradca, vedenie" : "Poradca") : "Vedenie firmy"} nadpis={ja.meno} zavri={zavri}>
      <div className="min-h-0 overflow-y-auto px-3 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <ul>
          {VIAC.map(({ href, nazov, Ikona }) => {
            const aktivna = jeAktivna(href, cesta);
            return (
              <li key={href}>
                <Link href={href} onClick={zavri} aria-current={aktivna ? "page" : undefined} className={`${riadokOkna} ${aktivna ? "bg-mata font-bold" : ""}`}>
                  <Ikona width={22} height={22} className="shrink-0 text-petrol" />
                  {nazov}
                  <Pocet href={href} />
                </Link>
              </li>
            );
          })}
        </ul>
        <form action="/odhlasenie" method="post" className="mt-2 border-t border-linka pt-2">
          <button type="submit" className={`${riadokOkna} text-tlmena`}>
            <IkonaVon width={22} height={22} className="shrink-0" />
            Odhlásiť sa
          </button>
        </form>
      </div>
    </Okno>
  );
}

function OknoPridat({ cesta, zavri }: { cesta: string; zavri: () => void }) {
  const okna = useOkna();
  // Na stránke klienta sa klient vyplní sám.
  const id = /^\/klient\/([^/]+)/.exec(cesta)?.[1];
  const klientId = id ? dekoduj(id) : undefined;
  const obsah = (Ikona: typeof IkonaUloha, nazov: string, popis: string): ReactNode => (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mata text-petrol">
        <Ikona width={22} height={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{nazov}</span>
        <span className="block text-sm text-tlmena">{popis}</span>
      </span>
      <IkonaVpravo width={18} height={18} className="shrink-0 text-petrol" />
    </>
  );
  return (
    <Okno nadpis="Čo chcete pridať?" zavri={zavri}>
      <div className="px-3 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          className={riadokOkna}
          onClick={() => {
            zavri();
            okna.novaUloha({ klientId });
          }}
        >
          {obsah(IkonaUloha, "Nová úloha", "Pre seba alebo pre kolegu")}
        </button>
        <button
          type="button"
          className={riadokOkna}
          onClick={() => {
            zavri();
            okna.zapisCasu({ klientId });
          }}
        >
          {obsah(IkonaHodiny, "Zapísať čas", "Na úlohe, e-maile alebo klientovi")}
        </button>
        <Link href="/klienti/novy" onClick={zavri} className={riadokOkna}>
          {obsah(IkonaKlienti, "Nový klient", "Firma, úrad alebo človek")}
        </Link>
      </div>
    </Okno>
  );
}
