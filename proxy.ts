import { NextResponse, type NextRequest } from "next/server";

// Rýchla kontrola: bez prihlásenia rovno na prihlasovaciu stránku (a po prihlásení späť).
// Skutočné overenie robí Frappe pri každom načítaní údajov (lib/frappe.ts).
export function proxy(request: NextRequest) {
  if (request.cookies.has("bp_token")) return NextResponse.next();
  const url = new URL("/prihlasenie", request.url);
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/") url.searchParams.set("kam", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Bez kontroly: prihlásenie a odhlásenie, súbory webu a rozhranie pre Claude (to má vlastné tokeny).
  matcher: ["/((?!prihlasenie|odhlasenie|_next/|\\.well-known/|mcp|oauth/token|icon|logo-|robots.txt).*)"],
};
