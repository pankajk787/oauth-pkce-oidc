import { NextResponse } from "next/server";
import { fetchOidcDiscovery, readOidcEnv } from "../../../lib/oidc";
import { setAuthCookies } from "../../../lib/auth";

function parseCookieHeader(cookieHeader: string): Record<string, string> {
  return cookieHeader
    .split(";")
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((cookie) => cookie.split("=", 2))
    .reduce<Record<string, string>>((result, [name, value]) => {
      if (name && value) {
        result[name] = decodeURIComponent(value);
      }
      return result;
    }, {});
}

export async function POST(req: Request) {
  const body = await req.json();
  const code = typeof body.code === "string" ? body.code : "";
  const state = typeof body.state === "string" ? body.state : "";

  if (!code || !state) {
    return NextResponse.json(
      { error: "Missing authorization code or state in the callback request." },
      { status: 400 },
    );
  }

  const cookieHeader = req.headers.get("cookie") ?? "";
  const cookies = parseCookieHeader(cookieHeader);
  const storedState = cookies["oauth_state"];
  const codeVerifier = cookies["oauth_pkce_verifier"];

  if (!storedState || !codeVerifier) {
    return NextResponse.json(
      { error: "Missing PKCE state or verifier cookies. Start the login process again." },
      { status: 400 },
    );
  }

  if (state !== storedState) {
    return NextResponse.json({ error: "Invalid state value." }, { status: 400 });
  }

  const env = readOidcEnv();
  const discovery = await fetchOidcDiscovery(env.issuer);

  const tokenRequest = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: env.redirectUri,
    client_id: env.clientId,
    code_verifier: codeVerifier,
  });

  if (env.clientSecret) {
    tokenRequest.set("client_secret", env.clientSecret);
  }

  const tokenResponse = await fetch(discovery.token_endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: tokenRequest.toString(),
  });

  const tokenPayload = await tokenResponse.json();
  if (!tokenResponse.ok) {
    return NextResponse.json(
      { error: "Token exchange failed.", details: tokenPayload },
      { status: tokenResponse.status },
    );
  }
//  ================================ DEMO ONLY CODE =============================
  // Return the token payload to the client for demo visibility while still
  // setting httpOnly cookies server-side. Redact the raw refresh token in the
  // JSON response to avoid leaking it to client-side scripts.
  const clientVisiblePayload = { ...tokenPayload } as Record<string, unknown>;
  if (clientVisiblePayload.refresh_token) {
    clientVisiblePayload.refresh_token = "REDACTED";
  }

  //  ================================ DEMO ONLY CODE =============================

  const response = NextResponse.json({ success: true, ...clientVisiblePayload });
  setAuthCookies(response, tokenPayload);
  response.cookies.delete("oauth_pkce_verifier");
  response.cookies.delete("oauth_state");
  return response;
}
