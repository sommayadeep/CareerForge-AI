"use client";

import "./welcome.css";
import Image from "next/image";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export function AuthGate({ configured, checking }: { configured: boolean; checking: boolean }) {
  const [error, setError] = useState(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).has("auth_error")
      ? "Google sign-in could not be completed. Check the provider settings and try again."
      : ""
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("auth_error")) {
      url.searchParams.delete("auth_error");
      window.history.replaceState({}, "", url);
    }
  }, []);

  async function signInWithGoogle() {
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Sign-in is not configured. Please contact the site administrator.");
      return;
    }

    setBusy(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (signInError) throw signInError;
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Could not connect to Google. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="welcome">
      <section className="welcome-copy">
        <Image src="/roleyukti-logo.png" alt="RoleYukti" width={1392} height={240} priority unoptimized />
        <h1>One resume.<br/><em>Tailored to the role.</em></h1>
        <p>Turn your skills and GitHub projects into a one-page resume for each job. Track applications in the same workspace.</p>
        {!configured ? (
          <p className="auth-message auth-error" role="alert">Sign-in is unavailable. Please contact the site administrator.</p>
        ) : (
          <>
            {!checking && error && <p className="auth-message auth-error" role="alert">{error}</p>}
            <button type="button" onClick={signInWithGoogle} disabled={busy || checking} aria-busy={busy || checking}>
              <span aria-hidden="true">G</span>
              {busy ? "Connecting…" : "Continue with Google"}
            </button>
          </>
        )}
      </section>
      <div className="dawn" aria-hidden="true">
        <div className="sun-disc"/>
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path fill="#9caecf" d="M0 20 Q240 25 475 96 T950 110 T1440 36 V240 H0Z"/>
          <path fill="#617fac" d="M0 82 Q180 48 440 130 T980 109 T1440 72 V240 H0Z"/>
          <path fill="#304e80" d="M0 93 C240 70 470 231 804 144 S1200 74 1440 115 V240 H0Z"/>
          <path fill="#10294e" d="M0 121 C320 216 480 106 810 153 S1230 200 1440 108 V240 H0Z"/>
        </svg>
      </div>
      <footer>Made by <strong>Sommayadeep Saha</strong></footer>
    </main>
  );
}
