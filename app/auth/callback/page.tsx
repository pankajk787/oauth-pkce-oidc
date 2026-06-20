'use client';

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import RedirectToProfileButton from "./RedirectToProfileButton";

type TokenResponse = {
  access_token?: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  scope?: string;
  [key: string]: unknown;
};

type JwtPayload = {
  [key: string]: unknown;
};

function base64UrlDecode(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const decoded = atob(padded);
  return decodeURIComponent(
    decoded
      .split("")
      .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`)
      .join(""),
  );
}

function decodeJwt(token: string) {
  const [headerPart, payloadPart] = token.split(".");
  if (!headerPart || !payloadPart) {
    return { header: null, payload: null };
  }

  try {
    const header = JSON.parse(base64UrlDecode(headerPart));
    const payload = JSON.parse(base64UrlDecode(payloadPart));
    return { header, payload } as { header: unknown; payload: JwtPayload };
  } catch {
    return { header: null, payload: null };
  }
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const [code, setCode] = useState<string | null>(null);
  const [state, setState] = useState<string | null>(null);
  const [status, setStatus] = useState<"waiting" | "exchanging" | "success" | "error">("waiting");
  const [result, setResult] = useState<TokenResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const urlSearchParams = new URLSearchParams(window.location.search);
    const codeParam = urlSearchParams.get("code");
    const stateParam = urlSearchParams.get("state");

    setCode(codeParam);
    setState(stateParam);

    if (!codeParam || !stateParam) {
      setStatus("error");
      setError("Missing authorization code or state in the callback URL.");
    }
  }, []);

  useEffect(() => {
    if (!code || !state) {
      return;
    }

    const exchangeCode = async () => {
      setStatus("exchanging");

      try {
        const response = await fetch("/api/auth/exchange", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ code, state }),
          credentials: "include",
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(
            typeof data === "object" && data !== null && "error" in data
              ? JSON.stringify(data)
              : String(data),
          );
        }

        setResult(data as TokenResponse);
        setStatus("success");
      } catch (caught) {
        setStatus("error");
        setError(caught instanceof Error ? caught.message : String(caught));
      }
    };

    exchangeCode();
  }, [code, state, router]);

  const decodedIdToken = useMemo(() => {
    if (!result?.id_token) {
      return null;
    }
    return decodeJwt(result.id_token);
  }, [result]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 px-6 py-10">
      <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold text-slate-950">OIDC Callback</h1>
        <p className="mt-3 text-slate-600">
          The app received an authorization code from the identity provider. It is now exchanging that code for tokens using PKCE.
        </p>

        <div className="mt-6 space-y-4">
          {status === "waiting" && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">Preparing to exchange code...</div>
          )}

          {status === "exchanging" && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-blue-800">
              Exchanging authorization code for tokens...
            </div>
          )}

          {status === "error" && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
              <strong>Error:</strong> {error}
            </div>
          )}

          {status === "success" && result && (
            <div className="space-y-5">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <h2 className="text-xl font-semibold text-slate-950">Tokens received</h2>
                <p className="mt-2 text-slate-600">The authorization code was exchanged successfully.</p>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <dt className="text-sm font-medium text-slate-500">Access token</dt>
                    <dd className="mt-2 text-sm text-slate-700 break-words">{result.access_token ?? "(not returned)"}</dd>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <dt className="text-sm font-medium text-slate-500">ID token</dt>
                    <dd className="mt-2 text-sm text-slate-700 break-words">{result.id_token ? "Received" : "Not returned"}</dd>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <dt className="text-sm font-medium text-slate-500">Refresh token</dt>
                    <dd className="mt-2 text-sm text-slate-700">{result.refresh_token ? "Received" : "Not returned"}</dd>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <dt className="text-sm font-medium text-slate-500">Token type</dt>
                    <dd className="mt-2 text-sm text-slate-700">{result.token_type ?? "unknown"}</dd>
                  </div>
                </dl>
              </div>

              {decodedIdToken?.payload && (
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <h2 className="text-xl font-semibold text-slate-950">Decoded ID token payload</h2>
                  <pre className="mt-3 overflow-x-auto rounded-2xl bg-slate-950 p-4 text-sm text-slate-50">
                    {JSON.stringify(decodedIdToken.payload, null, 2)}
                  </pre>
                </div>
              )}

              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <h2 className="text-xl font-semibold text-slate-950">What happened</h2>
                <ul className="mt-3 list-inside list-disc space-y-2 text-slate-600">
                  <li>The browser returned to this callback URL with a temporary authorization code.</li>
                  <li>The app used the saved PKCE verifier cookie and the returned code to call the token endpoint.</li>
                  <li>The identity provider returned tokens, including the ID token containing the user&apos;s OIDC claims.</li>
                </ul>
              </div>
              <RedirectToProfileButton />
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Return to demo home
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-50"
          >
            Restart login flow
          </Link>
        </div>
      </div>
    </div>
  );
}
