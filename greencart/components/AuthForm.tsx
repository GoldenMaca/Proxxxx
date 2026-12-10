"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AuthForm({
  inviteToken,
  authError,
  initialMode = "signin",
  selectedPlan,
}: {
  inviteToken?: string;
  authError?: string;
  initialMode?: "signin" | "signup";
  selectedPlan?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [businessType, setBusinessType] = useState("restaurant");
  const [message, setMessage] = useState(
    authError === "confirmation"
      ? "That confirmation link is invalid or expired. Try signing in or ask for a new invitation."
      : authError === "invite"
        ? "We couldn’t accept that workspace invitation. Sign in with the invited email or ask the Owner to send another."
        : "",
  );
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/businesses`,
            data: inviteToken
              ? { invite_token: inviteToken }
              : { workspace_name: workspaceName.trim(), workspace_type: businessType },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage("Check your email to confirm your account, then sign in.");
          setMode("signin");
          return;
        }
        router.push("/businesses");
        router.refresh();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      router.push("/businesses");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't complete that request.");
    } finally {
      setBusy(false);
    }
  }

  async function sendReset() {
    if (!email.trim()) {
      setMessage("Enter your email address first so we know where to send the reset link.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setMessage("If an account exists for that email, a password reset link is on its way.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't send a reset email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <a className="brand" href="/" aria-label="GreenCart home">
        <span className="brand-icon brand-letter">g</span> GreenCart
      </a>
      <div className="auth-layout">
        <section className="auth-intro">
          <p className="eyebrow">FOR RESTAURANTS AND FOOD TRUCKS</p>
          <h1>Keep this week’s buying list in one place.</h1>
          <p>Add items from different suppliers, check pack sizes, and leave notes for the person on the next shift.</p>
          <div className="intro-note"><span>01</span> Make the list. Your team can take it from there.</div>
        </section>

        <section className="auth-card">
          <div className="auth-heading">
            <p className="eyebrow">{inviteToken ? "TEAM INVITATION" : mode === "signin" ? "ACCOUNT ACCESS" : "NEW WORKSPACE"}</p>
              <h2>{inviteToken ? "Join your team" : mode === "signin" ? "Sign in" : "Create your account"}</h2>
            <p className="muted">{inviteToken ? "Create an account with the invited email address." : mode === "signin" ? "Use the email address linked to your workspace." : selectedPlan ? `You selected the proposed ${selectedPlan[0]?.toUpperCase()}${selectedPlan.slice(1)} plan. Paid access is not available yet.` : "Add your business details to get started."}</p>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {mode === "signup" && !inviteToken && (
              <>
                <label htmlFor="workspace">Business name</label>
                <input id="workspace" value={workspaceName} maxLength={100} minLength={2} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="e.g. Juniper Kitchen" required />
                <label htmlFor="business-type">Business type</label>
                <select id="business-type" value={businessType} onChange={(event) => setBusinessType(event.target.value)}>
                  <option value="restaurant">Restaurant</option>
                  <option value="food truck">Food truck</option>
                  <option value="other">Other</option>
                </select>
              </>
            )}
            <label htmlFor="email">Email address</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@yourbusiness.com" required />
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required />
            {message && <p className="form-message" role="status">{message}</p>}
            {!isSupabaseConfigured && <p className="auth-config-note" role="note">Connect Supabase to enable account access. The demo below is available without setup.</p>}
            <button className="button button-primary full-width auth-submit" type="submit" disabled={busy || !isSupabaseConfigured}>
              {busy ? <LoaderCircle size={17} className="spin" /> : mode === "signin" ? "Sign in" : "Create account"}
              {!busy && <span>→</span>}
            </button>
          </form>
          {mode === "signin" && <button className="text-button forgot-button" onClick={sendReset} disabled={busy || !isSupabaseConfigured}>Forgot password?</button>}
          <p className="auth-switch">
            {mode === "signin" ? "New to GreenCart?" : "Already have an account?"}{" "}
            <button className="text-button" onClick={() => { setMessage(""); setMode(mode === "signin" ? "signup" : "signin"); }}>
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
          <div className="demo-access">
            <p>Want to look around first? The demo uses fictional supplier and price information.</p>
            <button className="button button-outline full-width" onClick={() => router.push("/dashboard?demo=1")}>Try the demo <span>→</span></button>
          </div>
        </section>
      </div>
      <footer className="auth-footer"><span>GreenCart · Food buying lists for independent kitchens</span><a href="/">Back to the home page</a></footer>
    </main>
  );
}
