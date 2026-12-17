"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/browser";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ready, setReady] = useState(!isSupabaseConfigured());
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      return;
    }

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError("Could not validate this password reset link. Request a new one.");
      setHasRecoverySession(Boolean(data.session));
      setReady(true);
    });
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Account sign-in is not configured on this site.");
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage("Password updated. Redirecting to your private workspace...");
      window.setTimeout(() => router.replace("/"), 900);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update your password.");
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
          <p className="eyebrow">ACCOUNT RECOVERY</p>
          <h1>Set a new password</h1>
          {!isSupabaseConfigured() ? (
            <p className="auth-message auth-error">Account sign-in is not configured on this site.</p>
          ) : !ready ? (
            <p className="auth-description">Validating your reset link...</p>
          ) : !hasRecoverySession ? (
            <p className="auth-message auth-error">This reset link is invalid or expired. Request a new password reset from the sign-in page.</p>
          ) : (
            <>
              <p className="auth-description">Choose a new password for your RoleYukti account.</p>
              <form className="auth-form" onSubmit={submit}>
                <label className="field">New password
                  <input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
                </label>
                <label className="field">Confirm new password
                  <input type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
                </label>
                {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                {message && <p className="auth-message" role="status">{message}</p>}
                <button className="primary auth-submit" type="submit" disabled={busy}>
                  {busy ? "Updating..." : "Update password"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
