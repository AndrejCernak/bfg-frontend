import { ROZSAH, adresaWebu, jsonBezCache } from "@/lib/oauth";

/** Ako prebieha prihlásenie (RFC 8414). */
export async function GET(request: Request) {
  const web = adresaWebu(request.headers);
  return jsonBezCache({
    issuer: web,
    authorization_endpoint: `${web}/oauth/authorize`,
    token_endpoint: `${web}/oauth/token`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["none"],
    code_challenge_methods_supported: ["S256"],
    client_id_metadata_document_supported: true,
    authorization_response_iss_parameter_supported: true,
    scopes_supported: [ROZSAH],
  });
}
