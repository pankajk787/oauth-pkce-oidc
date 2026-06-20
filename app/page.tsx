export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl rounded-4xl border border-slate-200 bg-white p-10 shadow-lg">
        <h1 className="text-4xl font-semibold tracking-tight text-slate-950">OAuth + PKCE + OIDC learning demo</h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-600">
          This demo shows a complete Authorization Code flow with PKCE and OpenID Connect.
          The app uses dynamic discovery, generates a PKCE verifier/challenge, and exchanges the authorization code for tokens.
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6 rounded-3xl border border-slate-200 bg-slate-50 p-8">
            <section>
              <h2 className="text-2xl font-semibold text-slate-950">How it works</h2>
              <ul className="mt-4 space-y-3 text-slate-600">
                <li>
                  1. Click <strong>Start OAuth login</strong> to create a PKCE verifier, state, and redirect to the authorization endpoint.
                </li>
                <li>
                  2. Your identity provider authenticates the user and returns an authorization code to <code>/auth/callback</code>.
                </li>
                <li>
                  3. The app posts the code and saved verifier to <code>/api/auth/exchange</code> and receives tokens.
                </li>
                <li>
                  4. The callback page decodes the ID token so you can inspect the OIDC claims.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-slate-950">Environment variables</h2>
              <div className="mt-4 rounded-3xl bg-white p-5 shadow-sm">
                <p className="text-slate-600">
                  Set these values in <code className="rounded bg-slate-100 px-1 py-0.5">.env</code>:
                </p>
                <ul className="mt-3 space-y-2 text-slate-700">
                  <li><code>OIDC_ISSUER</code> — your provider&apos;s issuer URL</li>
                  <li><code>OIDC_CLIENT_ID</code> — your client identifier</li>
                  <li><code>OIDC_CLIENT_SECRET</code> — optional for confidential clients</li>
                  <li><code>OIDC_REDIRECT_URI</code> — typically <code>http://localhost:3000/auth/callback</code></li>
                  <li><code>OIDC_SCOPES</code> — e.g. <code>openid profile email offline_access</code></li>
                </ul>
              </div>
            </section>
          </div>

          <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-slate-950">Start the demo</h2>
              <p className="text-slate-600">
                After configuring <code>.env</code>, run <code>npm run dev</code> and open the app at <code>http://localhost:3000</code>.
              </p>
              <a
                href="/api/auth/authorize"
                className="inline-flex w-full items-center justify-center rounded-full bg-slate-950 px-6 py-4 text-base font-semibold text-white transition hover:bg-slate-800"
              >
                Start OAuth login
              </a>
            </div>

            <div className="rounded-3xl bg-slate-50 p-5">
              <h3 className="text-xl font-semibold text-slate-950">What you will learn</h3>
              <ul className="mt-4 space-y-2 text-slate-600">
                <li>Authorization Code flow in action</li>
                <li>How PKCE prevents interception of the authorization code</li>
                <li>How OIDC adds identity data with ID token claims</li>
                <li>How the browser and server exchange data securely</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
