import { ROZSAH, adresaWebu, jsonBezCache } from "@/lib/oauth";

/** Kde sa Claude prihlasuje, keď chce čítať /mcp (RFC 9728). */
export async function GET(request: Request) {
  const web = adresaWebu(request.headers);
  return jsonBezCache({
    resource: `${web}/mcp`,
    resource_name: "Babylo",
    authorization_servers: [web],
    bearer_methods_supported: ["header"],
    scopes_supported: [ROZSAH],
  });
}
