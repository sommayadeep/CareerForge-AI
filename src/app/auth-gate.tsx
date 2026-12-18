"use client";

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
    <main className="auth-page">
      <div className="auth-shell">
        <aside className="auth-story">
          <div className="auth-story-copy">
            <p className="eyebrow">YOUR CAREER WORKSPACE</p>
            <h2>Your work, <em>tailored</em> to the role.</h2>
            <p>RoleYukti is a standalone resume builder and job tracker. Match your skills and GitHub projects to a job description, then export a one-page resume in PDF or LaTeX.</p>
          </div>
          <div className="auth-story-note">
            <span className="status-dot" />
            <div><strong>Private by account</strong><span>Your career data stays in your workspace.</span></div>
          </div>
        </aside>
        <section className="auth-card">
          <div className="auth-story-brand">
            <Image
              src="/roleyukti-logo.png"
              alt="RoleYukti — Job-Tailored Resumes from Your GitHub"
              width={1392}
              height={240}
              unoptimized
              priority
            />
          </div>
          <p className="eyebrow">{configured ? "SIGN IN" : "SETUP REQUIRED"}</p>
          <h1>{configured ? "Welcome to RoleYukti" : "Accounts are not configured"}</h1>
          <p className="auth-description">
            {configured
              ? "Sign in with Google to open your private workspace."
              : "The site administrator must configure Supabase before users can sign in."}
          </p>
          {!configured ? (
            <div className="auth-message auth-error">Sign-in is unavailable until the server’s Supabase URL and public key are configured.</div>
          ) : (
            <>
              {!checking && error && <p className="auth-message auth-error" role="alert">{error}</p>}
              <button className="google-auth-button" type="button" onClick={signInWithGoogle} disabled={busy || checking} aria-busy={checking || busy}>
                <span className="google-g" aria-hidden="true">G</span>
                {busy ? "Connecting to Google..." : "Continue with Google"}
              </button>
              <p className="auth-google-note">First time here? Your private workspace is created automatically after you sign in.</p>
            </>
          )}
          <footer className="auth-credit">
            <a href="https://roleyukti.vercel.app/">roleyukti.vercel.app</a>
            <span>Made by Sommayadeep Saha</span>
          </footer>
        </section>
      </div>
    </main>
  );
}
