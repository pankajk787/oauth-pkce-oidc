'use client';

import { useEffect, useState } from "react";
import Link from "next/link";

type Profile = Record<string, unknown>;

type UserInfoResponse = {
  profile?: Profile;
  refreshed?: boolean;
  error?: string;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<"loading" | "success" | "error" | "refreshing">("loading");
  const [error, setError] = useState<string | null>(null);
  const [refreshed, setRefreshed] = useState(false);

  const loadProfile = async () => {
    setStatus("loading");
    setError(null);
    setRefreshed(false);

    const res = await fetch("/api/auth/userinfo", { cache: "no-store" });
    const data = (await res.json()) as UserInfoResponse;

    if (!res.ok) {
      setError(data.error ?? "Failed to load profile.");
      setStatus("error");
      return;
    }

    setProfile(data.profile ?? null);
    setRefreshed(Boolean(data.refreshed));
    setStatus("success");
  };

  const refreshToken = async () => {
    setStatus("refreshing");
    setError(null);

    const res = await fetch("/api/auth/refresh", { cache: "no-store" });
    const data = (await res.json()) as UserInfoResponse;

    if (!res.ok) {
      setError(data.error ?? "Failed to refresh.");
      setStatus("error");
      return;
    }

    await loadProfile();
  };

  useEffect(() => {
    loadProfile();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 px-6 py-10">
      <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold text-slate-950">Authenticated Profile</h1>
        <p className="mt-3 text-slate-600">This page shows the authenticated user profile and supports refresh token flow.</p>

        {status === "loading" && <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">Loading profile…</div>}
        {status === "refreshing" && <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-blue-800">Refreshing access token…</div>}
        {status === "error" && (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
            <strong>Error:</strong> {error}
          </div>
        )}

        {status === "success" && profile && (
          <div className="mt-6 space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="text-xl font-semibold text-slate-950">User info</h2>
              <pre className="mt-4 overflow-x-auto rounded-2xl bg-slate-950 p-4 text-sm text-white">
                {JSON.stringify(profile, null, 2)}
              </pre>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                onClick={refreshToken}
                className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Force refresh token
              </button>
              <Link
                href="/api/auth/logout"
                className="inline-flex items-center justify-center rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-50"
              >
                Logout
              </Link>
            </div>
            {refreshed && (
              <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800">
                Access token was refreshed successfully.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
