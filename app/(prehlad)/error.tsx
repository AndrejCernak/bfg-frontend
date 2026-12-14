"use client";

export default function Chyba({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-linka bg-karta p-8 text-center sm:p-10">
      <h1 className="font-serif text-3xl font-semibold">Údaje sa nepodarilo načítať</h1>
      <p className="mt-3 text-lg text-tlmena">
        Server teraz neodpovedá. Skúste to, prosím, znova o chvíľu. Ak to nepomôže, dajte vedieť správcovi.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="plynulo mt-8 rounded-xl bg-znacka px-6 py-3.5 text-lg font-semibold text-white hover:bg-[#16304f]"
      >
        Skúsiť znova
      </button>
    </div>
  );
}
