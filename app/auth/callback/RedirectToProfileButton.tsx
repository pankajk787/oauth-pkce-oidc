"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

type Props = {
  initialSeconds?: number;
};

export default function RedirectToProfileButton({ initialSeconds = 30 }: Props) {
  const router = useRouter();
  const [secondsLeft, setSecondsLeft] = useState<number>(initialSeconds);
  const pausedRef = useRef(false);
  const navCalledRef = useRef(false);
  const intervalRef = useRef<number | null>(null);

  const navigate = useCallback(() => {
    if (navCalledRef.current) return;
    navCalledRef.current = true;
    router.push("/profile");
  }, [router]);

  useEffect(() => {
    // use a single interval and respect pausedRef
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 0) return 0;
        if (pausedRef.current) return prev;
        const next = prev - 1;
        if (next <= 0) {
          // final tick -> navigate
          navigate();
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
      }
    };
  }, [navigate]);

  function handleMouseEnter() {
    pausedRef.current = true;
  }

  function handleMouseLeave() {
    pausedRef.current = false;
  }

  return (
    <div className="mt-6 flex items-center gap-3">
      <button
        onClick={navigate}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
      >
        Go to profile{secondsLeft > 0 ? ` (Redirecting in ${secondsLeft}s)` : ""}
      </button>
      <div className="text-sm text-slate-600">You will be redirected automatically. Hover the button to pause.</div>
    </div>
  );
}
