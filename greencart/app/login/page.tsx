import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    invite?: string;
    auth_error?: string;
    mode?: string;
    plan?: string;
  }>;
}) {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect("/businesses");
  }
  const { invite, auth_error: authError, mode, plan } = await searchParams;
  return (
    <AuthForm
      inviteToken={invite}
      authError={authError}
      initialMode={mode === "signup" ? "signup" : "signin"}
      selectedPlan={plan}
    />
  );
}
