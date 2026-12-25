import { createMcpHandler } from "@modelcontextprotocol/server";

import { sTokenom, volajFrappe } from "@/lib/frappe";
import { vytvorServer } from "@/lib/mcp";
import { ROZSAH, adresaWebu, jsonBezCache } from "@/lib/oauth";

// Rozhranie pre Claude (MCP, Streamable HTTP bez relácií). Každú požiadavku overí Frappe podľa tokenu.

const mcp = createMcpHandler((ctx) => vytvorServer(ctx.requestInfo ? adresaWebu(ctx.requestInfo.headers) : ""), {
  onerror: (e) => console.error("MCP:", e.message),
});

/** Odpoveď, po ktorej Claude otvorí prihlásenie. */
function neprihlaseny(web: string, mal: boolean): Response {
  const popis = `${mal ? `error="invalid_token", ` : ""}resource_metadata="${web}/.well-known/oauth-protected-resource/mcp", scope="${ROZSAH}"`;
  return jsonBezCache({ error: "invalid_token", error_description: "Treba sa prihlásiť." }, { status: 401, headers: { "WWW-Authenticate": `Bearer ${popis}` } });
}

async function obsluz(request: Request): Promise<Response> {
  const web = adresaWebu(request.headers);
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return neprihlaseny(web, false);
  const kto = await volajFrappe<{ cez_claude: boolean }>("web_ja", { akcia: "overenie" }, { token });
  if (!kto.ok && kto.status !== 401) return jsonBezCache({ error: "temporarily_unavailable" }, { status: 503 });
  if (!kto.ok || !kto.data.cez_claude) return neprihlaseny(web, true);
  return sTokenom(token, () => mcp.fetch(request));
}

export { obsluz as DELETE, obsluz as GET, obsluz as POST };
