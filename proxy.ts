import { NextResponse, type NextRequest } from "next/server";

// Rýchla kontrola: bez prihlásenia rovno na prihlasovaciu stránku.
// Skutočné overenie robí Frappe pri každom načítaní údajov (lib/frappe.ts).
export function proxy(request: NextRequest) {
  if (!request.cookies.has("bp_sid")) {
    return NextResponse.redirect(new URL("/prihlasenie", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!prihlasenie|_next/|favicon.ico|icon|apple-icon|robots.txt).*)"],
};
