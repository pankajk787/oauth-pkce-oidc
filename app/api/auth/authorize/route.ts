import { NextResponse } from "next/server";
import { fetchOidcDiscovery, readOidcEnv } from "../../../lib/oidc";
import { generateCodeChallenge, generateCodeVerifier, generateState } from "../../../lib/pkce";

export async function GET() {
  const env = readOidcEnv();
  const discovery = await fetchOidcDiscovery(env.issuer);

  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);
  const state = generateState();

  const query = new URLSearchParams({
    response_type: "code",
    client_id: env.clientId,
    redirect_uri: env.redirectUri,
    scope: env.scopes,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    access_type: "offline",
    prompt: "consent",
  });

  const redirectUrl = `${discovery.authorization_endpoint}?${query.toString()}`;
  const response = NextResponse.redirect(redirectUrl);

  const cookieOptions = {
    path: "/",
    sameSite: "lax" as const,
    maxAge: 300,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  };

  response.cookies.set("oauth_pkce_verifier", codeVerifier, cookieOptions);
  response.cookies.set("oauth_state", state, cookieOptions);

  return response;
}
