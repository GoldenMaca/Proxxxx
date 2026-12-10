import { redirect } from "next/navigation";
import Dashboard from "@/components/Dashboard";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string; workspace_id?: string }>;
}) {
  const { demo, workspace_id: workspaceId } = await searchParams;
  if (demo === "1") {
    return <Dashboard demo />;
  }
  if (!isSupabaseConfigured) {
    return <Dashboard demo />;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  return <Dashboard demo={false} initialWorkspaceId={workspaceId} />;
}
