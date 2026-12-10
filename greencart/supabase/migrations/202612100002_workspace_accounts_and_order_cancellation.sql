alter table public.workspaces
  add column cancellation_window_minutes smallint not null default 30
    check (cancellation_window_minutes in (30, 60));

alter table public.order_records
  add column cancellation_deadline timestamptz,
  add column canceled_at timestamptz;

update public.order_records
set cancellation_deadline = marked_at + interval '30 minutes';

alter table public.order_records
  alter column cancellation_deadline set default (now() + interval '30 minutes'),
  alter column cancellation_deadline set not null;

revoke update on public.workspaces from authenticated;
grant update (name, type) on public.workspaces to authenticated;

create or replace function public.create_workspace(
  workspace_name text,
  business_kind public.business_type
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  new_workspace_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in before creating a business workspace.';
  end if;
  if length(trim(workspace_name)) < 2 or length(trim(workspace_name)) > 100 then
    raise exception 'Business names must be between 2 and 100 characters.';
  end if;
  insert into public.workspaces (name, type)
  values (trim(workspace_name), business_kind)
  returning id into new_workspace_id;
  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, auth.uid(), 'Owner');
  return new_workspace_id;
end;
$$;

create or replace function public.set_workspace_cancellation_window(
  target_workspace uuid,
  requested_minutes smallint
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if requested_minutes not in (30, 60) then
    raise exception 'Choose a cancellation window of 30 or 60 minutes.';
  end if;
  if not public.has_workspace_role(target_workspace, array['Owner']::public.workspace_role[]) then
    raise exception 'Only a workspace Owner can change the cancellation window.';
  end if;
  update public.workspaces
  set cancellation_window_minutes = requested_minutes
  where id = target_workspace;
end;
$$;

create or replace function public.accept_workspace_invite(invite_token uuid)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  invite public.workspace_invites%rowtype;
  authenticated_email text;
begin
  authenticated_email := lower(coalesce(auth.jwt()->>'email', ''));
  if auth.uid() is null or authenticated_email = '' then
    raise exception 'Sign in with the invited email address to accept this invitation.';
  end if;

  select * into invite
  from public.workspace_invites
  where token = invite_token
    and lower(invited_email) = authenticated_email
  for update;
  if not found then
    raise exception 'This invitation does not match your signed-in email address.';
  end if;

  if invite.accepted_at is not null then
    if exists (
      select 1 from public.workspace_members
      where workspace_id = invite.workspace_id and user_id = auth.uid()
    ) then
      return invite.workspace_id;
    end if;
    raise exception 'This invitation has already been accepted.';
  end if;
  if invite.expires_at <= now() then
    raise exception 'This invitation has expired. Ask the workspace Owner to send another.';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (invite.workspace_id, auth.uid(), invite.role)
  on conflict (workspace_id, user_id) do nothing;
  update public.workspace_invites set accepted_at = now() where id = invite.id;
  return invite.workspace_id;
end;
$$;

create or replace function public.mark_cart_ordered(target_cart uuid, planned_date date)
returns setof public.order_records
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target_workspace uuid;
  current_status public.cart_status;
  cancellation_minutes smallint;
begin
  select workspace_id, status into target_workspace, current_status
  from public.carts where id = target_cart;
  if target_workspace is null or not public.has_workspace_role(
    target_workspace, array['Owner', 'Manager']::public.workspace_role[]
  ) then
    raise exception 'Only workspace Owners and Managers can mark carts as ordered.';
  end if;
  if current_status = 'Marked as ordered' then
    raise exception 'This cart has already been marked as ordered.';
  end if;
  if not exists (
    select 1 from public.cart_items
    where cart_id = target_cart and workspace_id = target_workspace
  ) then
    raise exception 'Add at least one item before marking this cart as ordered.';
  end if;

  select cancellation_window_minutes into cancellation_minutes
  from public.workspaces where id = target_workspace;
  update public.carts
  set status = 'Marked as ordered', planned_for = planned_date
  where id = target_cart and workspace_id = target_workspace;
  return query
    insert into public.order_records (
      workspace_id, cart_id, marked_by, cancellation_deadline
    )
    values (
      target_workspace, target_cart, auth.uid(),
      now() + make_interval(mins => cancellation_minutes)
    )
    returning *;
end;
$$;

create or replace function public.cancel_order_record(target_order uuid)
returns setof public.order_records
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  record_workspace uuid;
  record_cart uuid;
  record_canceled_at timestamptz;
  record_deadline timestamptz;
begin
  select workspace_id, cart_id, canceled_at, cancellation_deadline
  into record_workspace, record_cart, record_canceled_at, record_deadline
  from public.order_records
  where id = target_order
  for update;

  if record_workspace is null or not public.has_workspace_role(
    record_workspace, array['Owner', 'Manager']::public.workspace_role[]
  ) then
    raise exception 'Only workspace Owners and Managers can cancel an in-app order record.';
  end if;
  if record_canceled_at is not null then
    raise exception 'This in-app order record is already cancelled.';
  end if;
  if record_deadline <= now() then
    raise exception 'The cancellation window for this in-app order record has ended.';
  end if;

  update public.order_records set canceled_at = now() where id = target_order;
  update public.carts
  set status = 'Draft'
  where id = record_cart
    and workspace_id = record_workspace
    and status = 'Marked as ordered';
  return query select * from public.order_records where id = target_order;
end;
$$;

revoke all on function public.create_workspace(text, public.business_type) from public, anon;
revoke all on function public.set_workspace_cancellation_window(uuid, smallint) from public, anon;
revoke all on function public.accept_workspace_invite(uuid) from public, anon;
revoke all on function public.mark_cart_ordered(uuid, date) from public, anon;
revoke all on function public.cancel_order_record(uuid) from public, anon;
grant execute on function public.create_workspace(text, public.business_type) to authenticated;
grant execute on function public.set_workspace_cancellation_window(uuid, smallint) to authenticated;
grant execute on function public.accept_workspace_invite(uuid) to authenticated;
grant execute on function public.mark_cart_ordered(uuid, date) to authenticated;
grant execute on function public.cancel_order_record(uuid) to authenticated;
