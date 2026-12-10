import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const inviteToken = requestUrl.searchParams.get("invite");
  const destination = requestUrl.searchParams.get("next");
  const nextPath =
    destination?.startsWith("/") && !destination.startsWith("//")
      ? destination
      : "/businesses";

  if (!code) {
    const errorUrl = new URL("/login", requestUrl.origin);
    errorUrl.searchParams.set("auth_error", "confirmation");
    return NextResponse.redirect(errorUrl);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const errorUrl = new URL("/login", requestUrl.origin);
    errorUrl.searchParams.set("auth_error", "confirmation");
    return NextResponse.redirect(errorUrl);
  }

  if (inviteToken) {
    const { error: inviteError } = await supabase.rpc("accept_workspace_invite", {
      invite_token: inviteToken,
    });
    if (inviteError) {
      const errorUrl = new URL("/login", requestUrl.origin);
      errorUrl.searchParams.set("auth_error", "invite");
      return NextResponse.redirect(errorUrl);
    }
  }

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
