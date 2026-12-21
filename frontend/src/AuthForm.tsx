import { FormEvent, useState } from "react";
import { getAuthError, signIn, signOut } from "./auth";
import "./AuthForm.css";

export default function AuthForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [error, setError] = useState(getAuthError);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    signOut();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await signIn(String(form.get("email")), String(form.get("password")));
      onSignedIn();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <a className="brand" href="#dashboard">
          <span>A</span>Accountable
        </a>
        <h1>Welcome back</h1>
        <p>Sign in to continue to your team workspace.</p>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
