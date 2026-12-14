"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";

import { prihlasit, type StavPrihlasenia } from "@/app/actions";

const zaciatok: StavPrihlasenia = { chyba: null, email: "" };

const pole =
  "block w-full rounded-md border border-linka-silna bg-white px-3.5 py-2.5 outline-none focus:border-znacka focus:ring-3 focus:ring-znacka/10";

export function Formular() {
  const [stav, akcia, caka] = useActionState(prihlasit, zaciatok);
  const vyprsalo = useSearchParams().get("vyprsalo") === "1";

  return (
    <form action={akcia} className="space-y-5" noValidate>
      {vyprsalo && !stav.chyba && (
        <p className="rounded-md border border-linka bg-white px-4 py-3 text-[0.94rem]">
          Vaše prihlásenie vypršalo. Prihláste sa, prosím, znova.
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="email" className="block font-medium">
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
          className={pole}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="heslo" className="block font-medium">
          Heslo
        </label>
        <input id="heslo" name="heslo" type="password" autoComplete="current-password" required className={pole} />
      </div>

      {stav.chyba && (
        <p role="alert" className="text-[0.94rem] font-medium text-varovanie">
          {stav.chyba}
        </p>
      )}

      <button
        type="submit"
        disabled={caka}
        className="w-full rounded-md bg-znacka px-4 py-2.5 font-medium text-white transition-colors hover:bg-znacka-tmava disabled:opacity-70"
      >
        {caka ? "Prihlasujem…" : "Prihlásiť sa"}
      </button>
    </form>
  );
}
