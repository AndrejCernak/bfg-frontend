import Link from "next/link";

import { tlacidlo } from "@/components/ui";

export default function Nenajdene() {
  return (
    <div className="max-w-lg py-10">
      <h1 className="text-[1.6rem] font-semibold tracking-tight">Stránka sa nenašla</h1>
      <p className="mt-2 text-tlmena">Klient, hovor alebo e-mail už možno neexistuje alebo bol premenovaný.</p>
      <Link href="/klienti" className={`${tlacidlo} mt-6`}>
        Späť na klientov
      </Link>
    </div>
  );
}
