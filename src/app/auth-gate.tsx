"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/lib/supabase/browser";

export function AuthGate({ configured }: { configured: boolean }) {
  const [mode, setMode] = useState<"sign-in" | "sign-up" | "reset">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const supabase = createClient();
    if (!supabase) {
      setError("Account sign-in is not configured. Please contact the site administrator.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "reset") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        });
        if (resetError) throw resetError;
        setMessage("If an account exists for that address, password reset instructions have been sent.");
      } else if (mode === "sign-up") {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpError) throw signUpError;
        setMessage("Check your email to confirm your account, then sign in.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        setMessage("Signed in. Loading your private workspace...");
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Could not authenticate. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <aside className="auth-story">
          <div className="auth-story-brand">
            <div className="brand-mark">RY</div>
            <div><strong>RoleYukti</strong><span>Career clarity, with strategy</span></div>
          </div>
          <div className="auth-story-copy">
            <p className="eyebrow">CAREER STRATEGY, MADE PERSONAL</p>
            <h2>Make your next move with clarity.</h2>
            <p>Bring your experience, projects, and opportunities together in one thoughtful workspace.</p>
          </div>
          <div className="auth-story-note">
            <span className="status-dot" />
            <div><strong>Private by account</strong><span>Your career data stays in your workspace.</span></div>
          </div>
        </aside>
        <section className="auth-card">
          <p className="eyebrow">{configured ? (mode === "sign-in" ? "YOUR WORKSPACE AWAITS" : "START YOUR CAREER STRATEGY") : "SETUP REQUIRED"}</p>
          <h1>{configured ? (mode === "sign-in" ? "Welcome back" : "Create your account") : "Accounts are not configured"}</h1>
          <p className="auth-description">
            {configured
              ? mode === "reset"
                ? "Enter the email address for your account and we will send password reset instructions."
                : "Your profile, jobs, repositories, and resumes are private to your account."
              : "The site administrator must configure Supabase before users can create accounts."}
          </p>
          {!configured ? (
            <div className="auth-message auth-error">Sign-in is unavailable until the server’s Supabase URL and public key are configured.</div>
          ) : (
            <>
              <form className="auth-form" onSubmit={submit}>
                <label className="field">Email
                  <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
                </label>
                {mode !== "reset" && <>
                  <label className="field">Password
                    <input type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
                  </label>
                  <small className="auth-help">Use at least 8 characters. Your data is isolated from other accounts.</small>
                </>}
                {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                {message && <p className="auth-message" role="status">{message}</p>}
                <button className="primary auth-submit" type="submit" disabled={busy}>
                  {busy ? "Please wait..." : mode === "sign-in" ? "Sign in" : mode === "sign-up" ? "Create account" : "Send reset instructions"}
                </button>
              </form>
              {mode === "sign-in" && <button className="auth-mode-toggle auth-reset-toggle" onClick={() => {
                setMode("reset");
                setError("");
                setMessage("");
              }}>Forgot your password?</button>}
              <button className="auth-mode-toggle" onClick={() => {
                setMode((current) => current === "sign-up" ? "sign-in" : "sign-up");
                setError("");
                setMessage("");
              }}>
                {mode === "sign-up" ? "Already have an account? Sign in" : "New to RoleYukti? Create an account"}
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
