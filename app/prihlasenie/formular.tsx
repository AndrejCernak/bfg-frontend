"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";

import { prihlasit, type StavPrihlasenia } from "@/app/actions";

const zaciatok: StavPrihlasenia = { chyba: null, email: "" };

export function Formular() {
  const [stav, akcia, caka] = useActionState(prihlasit, zaciatok);
  const vyprsalo = useSearchParams().get("vyprsalo") === "1";

  return (
    <form action={akcia} className="space-y-6" noValidate>
      {vyprsalo && !stav.chyba && (
        <p className="rounded-xl border border-linka bg-znacka-jemna px-5 py-4 text-atrament">
          Vaše prihlásenie vypršalo. Prihláste sa, prosím, znova.
        </p>
      )}

      <div className="space-y-2">
        <label htmlFor="email" className="block text-lg font-medium">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          defaultValue={stav.email}
          required
          className="plynulo block w-full rounded-xl border-2 border-linka-silna bg-white px-4 py-3.5 text-lg outline-none focus:border-znacka"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="heslo" className="block text-lg font-medium">
          Heslo
        </label>
        <input
          id="heslo"
          name="heslo"
          type="password"
          autoComplete="current-password"
          required
          className="plynulo block w-full rounded-xl border-2 border-linka-silna bg-white px-4 py-3.5 text-lg outline-none focus:border-znacka"
        />
      </div>

      <p aria-live="polite" className="min-h-7 font-medium text-varovanie">
        {stav.chyba}
      </p>

      <button
        type="submit"
        disabled={caka}
        className="plynulo w-full rounded-xl bg-znacka px-6 py-4 text-lg font-semibold text-white hover:bg-[#16304f] disabled:opacity-70"
      >
        {caka ? "Prihlasujem…" : "Prihlásiť sa"}
      </button>
    </form>
  );
}
