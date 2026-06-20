export type OidcEnv = {
  issuer: string;
  clientId: string;
  redirectUri: string;
  scopes: string;
  clientSecret?: string;
};

export type OidcDiscovery = {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  userinfo_endpoint?: string;
  jwks_uri?: string;
};

export function readOidcEnv(): OidcEnv {
  const issuer = process.env.OIDC_ISSUER?.trim();
  const clientId = process.env.OIDC_CLIENT_ID?.trim();
  const redirectUri = process.env.OIDC_REDIRECT_URI?.trim();
  const scopes = process.env.OIDC_SCOPES?.trim() || "openid profile email offline_access";
  const clientSecret = process.env.OIDC_CLIENT_SECRET?.trim();

  if (!issuer) {
    throw new Error("Missing environment variable: OIDC_ISSUER");
  }

  if (!clientId) {
    throw new Error("Missing environment variable: OIDC_CLIENT_ID");
  }

  if (!redirectUri) {
    throw new Error("Missing environment variable: OIDC_REDIRECT_URI");
  }

  return {
    issuer,
    clientId,
    redirectUri,
    scopes,
    clientSecret: clientSecret || undefined,
  };
}

export async function fetchOidcDiscovery(issuer: string): Promise<OidcDiscovery> {
  const normalizedIssuer = issuer.endsWith("/") ? issuer.slice(0, -1) : issuer;
  const discoveryUrl = `${normalizedIssuer}/.well-known/openid-configuration`;

  const response = await fetch(discoveryUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to load OIDC discovery document from ${discoveryUrl}`);
  }

  const json = (await response.json()) as OidcDiscovery;
  if (!json.authorization_endpoint || !json.token_endpoint) {
    throw new Error("The OIDC issuer metadata is missing required endpoints.");
  }

  return json;
}
