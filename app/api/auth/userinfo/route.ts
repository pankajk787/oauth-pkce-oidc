import { NextResponse } from "next/server";
import { fetchOidcDiscovery, readOidcEnv } from "../../../lib/oidc";
import { parseCookies, refreshAccessToken } from "../../../lib/auth";

export async function GET(req: Request) {
  const cookies = parseCookies(req.headers.get("cookie") ?? "");
  const accessToken = cookies["oauth_access_token"];
  const refreshToken = cookies["oauth_refresh_token"];

  const env = readOidcEnv();
  const discovery = await fetchOidcDiscovery(env.issuer);

  if (!discovery.userinfo_endpoint) {
    return NextResponse.json({ error: "Userinfo endpoint is not available." }, { status: 500 });
  }

  if (!accessToken && !refreshToken) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (accessToken) {
    const profileResponse = await fetch(discovery.userinfo_endpoint, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (profileResponse.ok) {
      const profile = await profileResponse.json();
      return NextResponse.json({ profile, refreshed: false });
    }

    if (profileResponse.status !== 401) {
      const profile = await profileResponse.json().catch(() => null);
      return NextResponse.json({ error: "Could not load profile.", details: profile }, { status: profileResponse.status });
    }
  }

  if (refreshToken) {
    const { response, tokenPayload } = await refreshAccessToken(req);
    if (response.status !== 200) {
      return response;
    }

    const newAccessToken = tokenPayload?.access_token;
    if (!newAccessToken) {
      return NextResponse.json({ error: "Failed to refresh access token." }, { status: 401 });
    }

    const profileResponse = await fetch(discovery.userinfo_endpoint, {
      headers: {
        Authorization: `Bearer ${newAccessToken}`,
      },
    });

    if (!profileResponse.ok) {
      const profile = await profileResponse.json().catch(() => null);
      return NextResponse.json({ error: "Could not load profile after refresh.", details: profile }, { status: profileResponse.status });
    }

    const profile = await profileResponse.json();
    return NextResponse.json({ profile, refreshed: true });
  }

  return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
}
