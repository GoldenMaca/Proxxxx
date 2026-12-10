import { redirect } from "next/navigation";
import MissionLanding from "@/app/design-preview/page";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect("/businesses");
  }
  return <MissionLanding />;
}
