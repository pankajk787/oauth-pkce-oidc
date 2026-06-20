This is a lightweight OAuth + OIDC learning demo built with Next.js.

## What this project teaches

- Authorization Code flow using PKCE
- OpenID Connect discovery and ID token verification concepts
- Server-side token exchange in a secure callback
- Cookie-based state and verifier storage for the PKCE flow

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables in `.env`:

```env
# Copy the example and fill in real values:
cp .env.example .env

# Then edit `.env` and set the values (example shown):
OIDC_ISSUER=https://accounts.google.com
OIDC_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
OIDC_CLIENT_SECRET=
OIDC_REDIRECT_URI=http://localhost:3000/auth/callback
OIDC_SCOPES=openid profile email
```

3. Run the app:

```bash
npm run dev
```

For production build & start:

```bash
npm run build
npm run start
```

4. Open `http://localhost:3000` and click **Start OAuth login**.

## Using Google as provider

- Set `OIDC_ISSUER` to `https://accounts.google.com`.
- In Google Cloud Console, create an OAuth 2.0 Client ID and add `http://localhost:3000/auth/callback` as an authorized redirect URI.
- Use the client ID and client secret from Google in `.env`.

## Flow overview

- `/api/auth/authorize` builds the authorization URL with PKCE and redirects the browser.
- The identity provider sends the user back to `/auth/callback` with `code` and `state`.
- `/api/auth/exchange` verifies the state, sends the code and PKCE verifier to the token endpoint, and returns tokens.
- The callback page displays the token results and decodes the ID token.

## Demo token visibility (important)

- For security the app stores tokens in `httpOnly` cookies. Those cookies are not readable by client-side JavaScript.
- For learning purposes the token response from `/api/auth/exchange` is also returned in JSON so the callback UI can display fields. The `refresh_token` is redacted in that JSON response to reduce risk. Do not return raw tokens to browser JS in production.

## Notes

- Use an OIDC-compatible provider for this demo.
- Google works well with `OIDC_ISSUER=https://accounts.google.com`.
- The app relies on dynamic discovery via `/.well-known/openid-configuration`.
- `OIDC_CLIENT_SECRET` is optional if your provider allows public clients with PKCE, but Google web application credentials generally include a client secret.
