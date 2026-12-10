"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LoaderCircle } from "lucide-react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) throw error;
      setMessage("Password updated. Taking you to your businesses…");
      window.setTimeout(() => router.push("/businesses"), 1200);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update your password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <a className="brand" href="/" aria-label="GreenCart home"><span className="brand-icon brand-letter">g</span> GreenCart</a>
      <section className="auth-card">
        <p className="eyebrow">ACCOUNT SECURITY</p>
        <h1>Choose a new password</h1>
        <p className="muted">Use at least 8 characters to secure your account.</p>
        <form className="auth-form" onSubmit={savePassword}>
          <label htmlFor="new-password">New password</label>
          <input id="new-password" type="password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
          {message && <p className="form-message" role="status">{message}</p>}
          <button className="button button-primary full-width" type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="spin" size={17} /> : "Save password"}
          </button>
        </form>
      </section>
    </main>
  );
}
