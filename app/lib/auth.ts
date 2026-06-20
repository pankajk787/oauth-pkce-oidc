import { NextResponse } from "next/server";
import { fetchOidcDiscovery, readOidcEnv } from "./oidc";

export type AuthTokenPayload = {
  access_token?: string;
  refresh_token?: string;
  id_token?: string;
  expires_in?: number;
};

const commonCookieOptions = {
  path: "/",
  sameSite: "lax" as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};

export function parseCookies(cookieHeader: string): Record<string, string> {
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

export function setAuthCookies(response: NextResponse, tokenPayload: AuthTokenPayload) {
  if (tokenPayload.access_token) {
    response.cookies.set("oauth_access_token", tokenPayload.access_token, {
      ...commonCookieOptions,
      maxAge: tokenPayload.expires_in ?? 3600,
    });
  }

  if (tokenPayload.refresh_token) {
    response.cookies.set("oauth_refresh_token", tokenPayload.refresh_token, {
      ...commonCookieOptions,
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  if (tokenPayload.id_token) {
    response.cookies.set("oauth_id_token", tokenPayload.id_token, {
      ...commonCookieOptions,
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  if (tokenPayload.expires_in) {
    const expiresAt = String(Math.floor(Date.now() / 1000) + Number(tokenPayload.expires_in));
    response.cookies.set("oauth_expires_at", expiresAt, {
      ...commonCookieOptions,
      maxAge: tokenPayload.expires_in,
    });
  }
}

export function clearAuthCookies(response: NextResponse) {
  ["oauth_access_token", "oauth_refresh_token", "oauth_id_token", "oauth_expires_at"].forEach((name) => {
    response.cookies.delete(name);
  });
}

export async function refreshAccessToken(req: Request) {
  const cookies = parseCookies(req.headers.get("cookie") ?? "");
  const refreshToken = cookies["oauth_refresh_token"];

  if (!refreshToken) {
    return {
      response: NextResponse.json({ error: "Missing refresh token" }, { status: 401 }),
      tokenPayload: undefined,
    };
  }

  const env = readOidcEnv();
  const discovery = await fetchOidcDiscovery(env.issuer);

  const tokenRequest = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: env.clientId,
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
    const response = NextResponse.json(
      { error: "Refresh token exchange failed.", details: tokenPayload },
      { status: 401 },
    );
    clearAuthCookies(response);
    return { response, tokenPayload: undefined };
  }

  const response = NextResponse.json({ success: true });
  setAuthCookies(response, { ...tokenPayload, refresh_token: refreshToken });
  return { response, tokenPayload };
}
