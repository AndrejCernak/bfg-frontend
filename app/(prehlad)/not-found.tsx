import Link from "next/link";

export default function Nenajdene() {
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-linka bg-karta p-8 text-center sm:p-10">
      <h1 className="font-serif text-3xl font-semibold">Klient sa nenašiel</h1>
      <p className="mt-3 text-lg text-tlmena">Tento klient už možno neexistuje alebo bol premenovaný.</p>
      <Link
        href="/"
        className="plynulo mt-8 inline-block rounded-xl bg-znacka px-6 py-3.5 text-lg font-semibold text-white hover:bg-[#16304f]"
      >
        Späť na zoznam klientov
      </Link>
    </div>
  );
}
