"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, LogOut, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type BusinessOption = {
  id: string;
  name: string;
  type: string;
  role: string;
};

export default function BusinessChooser({
  businesses,
  email,
}: {
  businesses: BusinessOption[];
  email: string;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"restaurant" | "food truck" | "other">("restaurant");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function createBusiness(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Enter a business name with at least two characters.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { data: workspaceId, error: createError } = await createClient().rpc("create_workspace", {
        workspace_name: name.trim(),
        business_kind: type,
      });
      if (createError) throw createError;
      router.push(`/dashboard?workspace_id=${workspaceId}`);
      router.refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create this business workspace.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const { error: signOutError } = await createClient().auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="business-picker-page">
      <header className="business-picker-header">
        <a className="brand" href="/"><span className="brand-icon brand-letter">g</span> GreenCart</a>
        <button className="text-button" onClick={() => void signOut()}><LogOut size={15} /> Sign out</button>
      </header>
      <section className="business-picker-content">
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h1>Which business are you working on?</h1>
        <p className="muted">Each workspace is for one business. You can switch between businesses here.</p>
        <p className="business-picker-email">{email}</p>

        {businesses.length > 0 && (
          <div className="business-option-list">
            {businesses.map((business) => (
              <a className="business-option" href={`/dashboard?workspace_id=${business.id}`} key={business.id}>
                <span className="business-option-initial">{business.name.slice(0, 1).toUpperCase()}</span>
                <span className="business-option-copy">
                  <strong>{business.name}</strong>
                  <small>{business.type} · {business.role}</small>
                </span>
                <ArrowRight size={18} />
              </a>
            ))}
          </div>
        )}

        {creating ? (
          <form className="business-create-form" onSubmit={(event) => void createBusiness(event)}>
            <h2>Add another business</h2>
            <label htmlFor="business-name">Business name</label>
            <input id="business-name" value={name} maxLength={100} minLength={2} onChange={(event) => setName(event.target.value)} placeholder="e.g. Cedar Street Tacos" required />
            <label htmlFor="business-type">Business type</label>
            <select id="business-type" value={type} onChange={(event) => setType(event.target.value as typeof type)}>
              <option value="restaurant">Restaurant</option>
              <option value="food truck">Food truck</option>
              <option value="other">Other</option>
            </select>
            {error && <p className="form-message" role="alert">{error}</p>}
            <div className="business-create-actions">
              <button type="button" className="button button-outline" onClick={() => { setCreating(false); setError(""); }}>Back</button>
              <button type="submit" className="button button-primary" disabled={busy}>
                {busy ? <LoaderCircle size={16} className="spin" /> : <Plus size={16} />} Create business
              </button>
            </div>
          </form>
        ) : (
          <button className="button button-outline add-business-button" onClick={() => setCreating(true)}>
            <Plus size={16} /> Add a business
          </button>
        )}
        {error && !creating && <p className="form-message" role="alert">{error}</p>}
        {businesses.length === 0 && !creating && (
          <p className="business-empty-note">No business workspaces are linked to this account yet. Create one above or accept an invitation from your email.</p>
        )}
      </section>
    </main>
  );
}
