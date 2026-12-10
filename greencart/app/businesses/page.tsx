import { redirect } from "next/navigation";
import BusinessChooser, { type BusinessOption } from "@/components/BusinessChooser";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function BusinessesPage() {
  if (!isSupabaseConfigured) redirect("/");
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) redirect("/login");

  const { data: memberships, error: membershipsError } = await supabase
    .from("workspace_members")
    .select("workspace_id, role, workspace:workspaces(id, name, type)")
    .order("created_at");
  if (membershipsError) throw membershipsError;

  const businesses = (memberships ?? []).flatMap((membership) => {
    const workspace = Array.isArray(membership.workspace)
      ? membership.workspace[0]
      : membership.workspace;
    return workspace
      ? [{
          id: workspace.id,
          name: workspace.name,
          type: workspace.type,
          role: membership.role,
        } satisfies BusinessOption]
      : [];
  });

  return <BusinessChooser businesses={businesses} email={user.email ?? ""} />;
}
