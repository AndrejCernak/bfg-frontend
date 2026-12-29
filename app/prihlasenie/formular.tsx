"use client";

import { useSearchParams } from "next/navigation";
import { startTransition, useActionState } from "react";

import { type StavPrihlasenia, prihlasit } from "@/app/actions";
import { pole, popisPola, tlacidlo } from "@/components/ui";

const zaciatok: StavPrihlasenia = { chyba: null, email: "" };

export function Formular() {
  const [stav, akcia, caka] = useActionState(prihlasit, zaciatok);
  const q = useSearchParams();

  return (
    <form
      action={akcia}
      onSubmit={(e) => {
        // Bez automatického vyprázdnenia polí po chybe.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => akcia(data));
      }}
      className="space-y-5"
      noValidate
    >
      {q.get("vyprsalo") === "1" && !stav.chyba && (
        <p className="rounded-xl bg-mata px-4 py-3 text-[0.94rem]">Vaše prihlásenie vypršalo. Prihláste sa, prosím, znova.</p>
      )}
      {q.get("odkaz") === "neplati" && !stav.chyba && (
        <p className="rounded-xl bg-mata px-4 py-3 text-[0.94rem]">Odkaz z appky už neplatí. Otvorte systém z appky znova, alebo sa prihláste tu.</p>
      )}
      <input type="hidden" name="kam" value={q.get("kam") ?? ""} />
      <div>
        <label htmlFor="email" className={popisPola}>
          E-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="username" inputMode="email" defaultValue={stav.email} required className={pole} />
      </div>
      <div>
        <label htmlFor="heslo" className={popisPola}>
          Heslo
        </label>
        <input id="heslo" name="heslo" type="password" autoComplete="current-password" required className={pole} />
      </div>
      {stav.chyba && (
        <p role="alert" className="text-[0.94rem] font-bold text-varovanie">
          {stav.chyba}
        </p>
      )}
      <button type="submit" disabled={caka} className={`${tlacidlo.hlavne} w-full py-3!`}>
        {caka ? "Prihlasujem…" : "Prihlásiť sa"}
      </button>
    </form>
  );
}
