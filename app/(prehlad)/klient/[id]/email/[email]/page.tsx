import { redirect } from "next/navigation";
import { Suspense } from "react";

import { dekoduj, hrefEmail } from "@/lib/cesty";

/** Staršia adresa e-mailu. E-mail má teraz vlastnú stránku, lebo ešte nemusí patriť klientovi. */
export default function StaraAdresa({ params }: PageProps<"/klient/[id]/email/[email]">) {
  return (
    <Suspense>
      <Presmeruj params={params} />
    </Suspense>
  );
}

async function Presmeruj({ params }: { params: PageProps<"/klient/[id]/email/[email]">["params"] }): Promise<null> {
  redirect(hrefEmail(dekoduj((await params).email)));
}
