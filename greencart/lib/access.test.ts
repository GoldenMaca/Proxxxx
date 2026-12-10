import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { shouldRequireAuthentication } from "./access";

describe("workspace access controls", () => {
  it("protects the dashboard when Supabase auth is configured", () => {
    expect(shouldRequireAuthentication("/dashboard", true)).toBe(true);
    expect(shouldRequireAuthentication("/dashboard/settings", true)).toBe(true);
    expect(shouldRequireAuthentication("/businesses", true)).toBe(true);
    expect(shouldRequireAuthentication("/", true)).toBe(false);
    expect(shouldRequireAuthentication("/dashboard", false)).toBe(false);
  });

  it("defines workspace-scoped RLS for business data and limits cart edits to managers", () => {
    const sql = readFileSync(resolve(process.cwd(), "supabase/migrations/202612100001_initial_schema.sql"), "utf8");
    for (const table of [
      "workspaces", "workspace_members", "carts", "cart_items", "saved_lists",
      "saved_list_items", "notifications", "order_records", "workspace_invites",
    ]) {
      expect(sql).toContain(`alter table public.${table} enable row level security`);
    }
    expect(sql).toContain('create policy "Members can view cart items" on public.cart_items');
    expect(sql).toContain('create policy "Managers can update cart items" on public.cart_items');
    expect(sql).toContain('public.has_workspace_role(workspace_id, array[\'Owner\', \'Manager\']::public.workspace_role[])');
    expect(sql).toContain("where workspace_id = target_workspace and user_id = auth.uid()");
    expect(sql).toContain("public.update_cart_item_note(item_id uuid, new_note text)");
    expect(sql).toContain("public.mark_cart_ordered(target_cart uuid, planned_date date)");
    expect(sql).toContain("revoke update on public.carts from authenticated");
    expect(sql).toContain("status = 'Draft'");
    expect(sql).not.toContain('create policy "Managers can record orders"');
  });

  it("limits workspace creation, invitation acceptance, and cancellation to their authorized users", () => {
    const sql = readFileSync(resolve(process.cwd(), "supabase/migrations/202612100002_workspace_accounts_and_order_cancellation.sql"), "utf8");
    expect(sql).toContain("create or replace function public.create_workspace(");
    expect(sql).toContain("values (new_workspace_id, auth.uid(), 'Owner')");
    expect(sql).toContain("lower(invited_email) = authenticated_email");
    expect(sql).toContain("invite.expires_at <= now()");
    expect(sql).toContain("requested_minutes not in (30, 60)");
    expect(sql).toContain("public.has_workspace_role(target_workspace, array['Owner']::public.workspace_role[])");
    expect(sql).toContain("now() + make_interval(mins => cancellation_minutes)");
    expect(sql).toContain("record_deadline <= now()");
    expect(sql).toContain("public.has_workspace_role(\n    record_workspace, array['Owner', 'Manager']::public.workspace_role[]");
  });
});
