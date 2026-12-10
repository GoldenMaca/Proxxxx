create extension if not exists pgcrypto;

create type public.workspace_role as enum ('Owner', 'Manager', 'Staff');
create type public.business_type as enum ('restaurant', 'food truck', 'other');
create type public.cart_status as enum (
  'Draft',
  'Ready for review',
  'Approved',
  'Marked as ordered'
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 100),
  type public.business_type not null default 'restaurant',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.workspace_role not null default 'Staff',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  name text not null,
  short_name text not null,
  color text not null default 'sage',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, workspace_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id),
  name text not null,
  brand text not null,
  category text not null,
  pack_size text not null,
  unit text not null,
  demo_price numeric(10, 2) not null check (demo_price >= 0),
  availability text not null default 'Available'
    check (availability in ('Available', 'Low stock', 'Unavailable')),
  emoji text not null default '🥬',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, workspace_id)
);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null default 'Planning cart',
  status public.cart_status not null default 'Draft',
  planned_for date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id)
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  cart_id uuid not null,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  supplier_name text not null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  brand text not null default '',
  pack_size text not null default '',
  unit text not null default 'case',
  quantity integer not null default 1 check (quantity between 1 and 999),
  price_snapshot numeric(10, 2) not null check (price_snapshot >= 0),
  note text not null default '' check (length(note) <= 500),
  added_by uuid references auth.users(id) on delete set null,
  added_at timestamptz not null default now(),
  foreign key (cart_id, workspace_id)
    references public.carts(id, workspace_id) on delete cascade
);

create table public.saved_lists (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  reminder_cadence text not null default 'None'
    check (reminder_cadence in ('None', 'Weekly', 'Every 2 weeks')),
  last_used_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id)
);

create table public.saved_list_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  saved_list_id uuid not null,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  supplier_name text not null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  brand text not null default '',
  pack_size text not null default '',
  unit text not null default 'case',
  quantity integer not null default 1 check (quantity between 1 and 999),
  price_snapshot numeric(10, 2) not null check (price_snapshot >= 0),
  note text not null default '' check (length(note) <= 500),
  foreign key (saved_list_id, workspace_id)
    references public.saved_lists(id, workspace_id) on delete cascade
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  supplier_name text not null,
  note text not null default '',
  substitute_product_id uuid references public.products(id) on delete set null,
  is_read boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.order_records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  cart_id uuid not null,
  marked_by uuid references auth.users(id) on delete set null,
  marked_at timestamptz not null default now(),
  note text not null default 'Marked as ordered in GreenCart; no order was sent.',
  foreign key (cart_id, workspace_id)
    references public.carts(id, workspace_id) on delete cascade
);

create table public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  invited_email text not null,
  role public.workspace_role not null check (role in ('Manager', 'Staff')),
  token uuid not null unique default gen_random_uuid(),
  invited_by uuid not null references auth.users(id) on delete cascade,
  accepted_at timestamptz,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

create index cart_items_workspace_cart_idx on public.cart_items(workspace_id, cart_id);
create index saved_list_items_workspace_list_idx on public.saved_list_items(workspace_id, saved_list_id);
create index notifications_workspace_unread_idx on public.notifications(workspace_id, is_read);
create index products_workspace_category_idx on public.products(workspace_id, category);

create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace and user_id = auth.uid()
  );
$$;

create or replace function public.has_workspace_role(
  target_workspace uuid,
  allowed_roles public.workspace_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace
      and user_id = auth.uid()
      and role = any(allowed_roles)
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();
create trigger carts_updated_at before update on public.carts
  for each row execute function public.set_updated_at();
create trigger saved_lists_updated_at before update on public.saved_lists
  for each row execute function public.set_updated_at();

create or replace function public.validate_product_supplier()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  supplier_workspace uuid;
begin
  select workspace_id into supplier_workspace
  from public.suppliers where id = new.supplier_id;
  if not found or (supplier_workspace is not null and supplier_workspace <> new.workspace_id) then
    raise exception 'Product supplier must be a demo supplier or belong to this workspace.';
  end if;
  return new;
end;
$$;

create trigger products_validate_supplier before insert or update on public.products
  for each row execute function public.validate_product_supplier();

create or replace function public.protect_last_owner()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.role = 'Owner' then
    if tg_op = 'DELETE' then
      if not exists (
        select 1 from public.workspace_members
        where workspace_id = old.workspace_id
          and user_id <> old.user_id
          and role = 'Owner'
      ) then
        raise exception 'A workspace must keep at least one owner.';
      end if;
    elsif new.role <> 'Owner' and not exists (
      select 1 from public.workspace_members
      where workspace_id = old.workspace_id
        and user_id <> old.user_id
        and role = 'Owner'
    ) then
      raise exception 'A workspace must keep at least one owner.';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger workspace_members_protect_owner
  before update of role on public.workspace_members
  for each row execute function public.protect_last_owner();
create trigger workspace_members_protect_owner_delete
  before delete on public.workspace_members
  for each row execute function public.protect_last_owner();

create or replace function public.update_cart_item_note(item_id uuid, new_note text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target_workspace uuid;
begin
  if length(new_note) > 500 then
    raise exception 'Cart notes must be 500 characters or fewer.';
  end if;
  select workspace_id into target_workspace
  from public.cart_items where id = item_id;
  if target_workspace is null or not public.is_workspace_member(target_workspace) then
    raise exception 'You do not have access to this cart item.';
  end if;
  update public.cart_items set note = trim(new_note) where id = item_id;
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
  update public.carts
  set status = 'Marked as ordered', planned_for = planned_date
  where id = target_cart and workspace_id = target_workspace;
  return query
    insert into public.order_records (workspace_id, cart_id, marked_by)
    values (target_workspace, target_cart, auth.uid())
    returning *;
end;
$$;

create or replace function public.update_cart_state(
  target_cart uuid,
  requested_status public.cart_status,
  planned_date date
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target_workspace uuid;
  current_status public.cart_status;
begin
  select workspace_id, status into target_workspace, current_status
  from public.carts where id = target_cart;
  if target_workspace is null or not public.has_workspace_role(
    target_workspace, array['Owner', 'Manager']::public.workspace_role[]
  ) then
    raise exception 'Only workspace Owners and Managers can edit cart status.';
  end if;
  if current_status = 'Marked as ordered' or requested_status = 'Marked as ordered' then
    raise exception 'Use a fresh cart after an order is marked.';
  end if;
  update public.carts
  set status = requested_status, planned_for = planned_date
  where id = target_cart and workspace_id = target_workspace;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  invite public.workspace_invites%rowtype;
  workspace_id uuid;
  business_name text;
  business_kind public.business_type;
begin
  if new.raw_user_meta_data ? 'invite_token' then
    select * into invite
    from public.workspace_invites
    where token = (new.raw_user_meta_data->>'invite_token')::uuid
      and lower(invited_email) = lower(new.email)
      and accepted_at is null
      and expires_at > now()
    for update;
    if not found then
      raise exception 'This workspace invitation is invalid or expired.';
    end if;
    insert into public.workspace_members (workspace_id, user_id, role)
    values (invite.workspace_id, new.id, invite.role);
    update public.workspace_invites set accepted_at = now() where id = invite.id;
    return new;
  end if;

  business_name := trim(coalesce(new.raw_user_meta_data->>'workspace_name', ''));
  if length(business_name) < 2 or length(business_name) > 100 then
    raise exception 'Enter a workspace name between 2 and 100 characters.';
  end if;
  business_kind := coalesce(
    nullif(new.raw_user_meta_data->>'workspace_type', '')::public.business_type,
    'restaurant'
  );
  insert into public.workspaces (name, type)
  values (business_name, business_kind)
  returning id into workspace_id;
  insert into public.workspace_members (workspace_id, user_id, role)
  values (workspace_id, new.id, 'Owner');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.has_workspace_role(uuid, public.workspace_role[]) from public, anon;
revoke all on function public.set_updated_at() from public, anon;
revoke all on function public.validate_product_supplier() from public, anon;
revoke all on function public.protect_last_owner() from public, anon;
revoke all on function public.handle_new_user() from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.has_workspace_role(uuid, public.workspace_role[]) to authenticated;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.saved_lists enable row level security;
alter table public.saved_list_items enable row level security;
alter table public.notifications enable row level security;
alter table public.order_records enable row level security;
alter table public.workspace_invites enable row level security;

create policy "Members can view their workspace" on public.workspaces
  for select using (public.is_workspace_member(id));
create policy "Owners and managers can edit workspace" on public.workspaces
  for update using (public.has_workspace_role(id, array['Owner', 'Manager']::public.workspace_role[]))
  with check (public.has_workspace_role(id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Owners can delete workspace" on public.workspaces
  for delete using (public.has_workspace_role(id, array['Owner']::public.workspace_role[]));

create policy "Members can view workspace membership" on public.workspace_members
  for select using (public.is_workspace_member(workspace_id));
create policy "Owners can add members" on public.workspace_members
  for insert with check (public.has_workspace_role(workspace_id, array['Owner']::public.workspace_role[]));
create policy "Owners can manage roles" on public.workspace_members
  for update using (public.has_workspace_role(workspace_id, array['Owner']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['Owner']::public.workspace_role[]));
create policy "Owners can remove members" on public.workspace_members
  for delete using (public.has_workspace_role(workspace_id, array['Owner']::public.workspace_role[]));

create policy "Members can view demo and own suppliers" on public.suppliers
  for select using (workspace_id is null or public.is_workspace_member(workspace_id));
create policy "Managers can add own suppliers" on public.suppliers
  for insert with check (workspace_id is not null and public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Managers can edit own suppliers" on public.suppliers
  for update using (workspace_id is not null and public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]))
  with check (workspace_id is not null and public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Managers can remove own suppliers" on public.suppliers
  for delete using (workspace_id is not null and public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));

create policy "Members can view demo and own products" on public.products
  for select using (workspace_id is null or public.is_workspace_member(workspace_id));
create policy "Managers can add own products" on public.products
  for insert with check (workspace_id is not null and public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Managers can edit own products" on public.products
  for update using (workspace_id is not null and public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]))
  with check (workspace_id is not null and public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Managers can remove own products" on public.products
  for delete using (workspace_id is not null and public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));

create policy "Members can view carts" on public.carts
  for select using (public.is_workspace_member(workspace_id));
create policy "Members can create carts" on public.carts
  for insert with check (
    public.is_workspace_member(workspace_id)
    and status = 'Draft'
    and (created_by is null or created_by = auth.uid())
  );
create policy "Managers can edit carts" on public.carts
  for update using (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Members can view cart items" on public.cart_items
  for select using (public.is_workspace_member(workspace_id));
create policy "Members can add cart items" on public.cart_items
  for insert with check (
    public.is_workspace_member(workspace_id)
    and (added_by is null or added_by = auth.uid())
    and (
      public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[])
      or exists (
        select 1 from public.carts as target_cart
        where target_cart.id = cart_items.cart_id
          and target_cart.workspace_id = cart_items.workspace_id
          and target_cart.status = 'Draft'
      )
    )
  );
create policy "Managers can update cart items" on public.cart_items
  for update using (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Managers can remove cart items" on public.cart_items
  for delete using (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));

create policy "Members can view saved lists" on public.saved_lists
  for select using (public.is_workspace_member(workspace_id));
create policy "Managers can create saved lists" on public.saved_lists
  for insert with check (
    public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[])
    and (created_by is null or created_by = auth.uid())
  );
create policy "Managers can edit saved lists" on public.saved_lists
  for update using (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Managers can delete saved lists" on public.saved_lists
  for delete using (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));

create policy "Members can view saved list items" on public.saved_list_items
  for select using (public.is_workspace_member(workspace_id));
create policy "Managers can create saved list items" on public.saved_list_items
  for insert with check (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Managers can edit saved list items" on public.saved_list_items
  for update using (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));
create policy "Managers can delete saved list items" on public.saved_list_items
  for delete using (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));

create policy "Members can view notifications" on public.notifications
  for select using (public.is_workspace_member(workspace_id));
create policy "Members can add notifications" on public.notifications
  for insert with check (
    public.is_workspace_member(workspace_id)
    and (created_by is null or created_by = auth.uid())
  );
create policy "Members can mark notifications read" on public.notifications
  for update using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy "Managers can remove notifications" on public.notifications
  for delete using (public.has_workspace_role(workspace_id, array['Owner', 'Manager']::public.workspace_role[]));

create policy "Members can view order history" on public.order_records
  for select using (public.is_workspace_member(workspace_id));

create policy "Owners can view workspace invites" on public.workspace_invites
  for select using (public.has_workspace_role(workspace_id, array['Owner']::public.workspace_role[]));
create policy "Owners can create workspace invites" on public.workspace_invites
  for insert with check (
    public.has_workspace_role(workspace_id, array['Owner']::public.workspace_role[])
    and invited_by = auth.uid()
  );
create policy "Owners can revoke workspace invites" on public.workspace_invites
  for delete using (public.has_workspace_role(workspace_id, array['Owner']::public.workspace_role[]));

grant usage on schema public to authenticated, anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on function public.update_cart_item_note(uuid, text) from public, anon;
grant execute on function public.update_cart_item_note(uuid, text) to authenticated;
revoke all on function public.mark_cart_ordered(uuid, date) from public, anon;
grant execute on function public.mark_cart_ordered(uuid, date) to authenticated;
revoke all on function public.update_cart_state(uuid, public.cart_status, date) from public, anon;
grant execute on function public.update_cart_state(uuid, public.cart_status, date) to authenticated;
revoke update on public.carts from authenticated;

insert into public.suppliers (id, workspace_id, name, short_name, color, is_demo) values
  ('00000000-0000-4000-8000-000000000001', null, 'Cedar Grove Produce Co. · Demo', 'Cedar Grove', 'sage', true),
  ('00000000-0000-4000-8000-000000000002', null, 'Little Dock Dairy · Demo', 'Little Dock', 'blue', true),
  ('00000000-0000-4000-8000-000000000003', null, 'Northstar Pantry · Demo', 'Northstar', 'gold', true);

insert into public.products (
  id, workspace_id, supplier_id, name, brand, category, pack_size,
  unit, demo_price, availability, emoji, is_demo
) values
  ('00000000-0000-4000-8000-000000000101', null, '00000000-0000-4000-8000-000000000001', 'Roma tomatoes', 'Field & Ferry', 'Produce', '25 lb case', 'case', 28.50, 'Available', '🍅', true),
  ('00000000-0000-4000-8000-000000000102', null, '00000000-0000-4000-8000-000000000001', 'Hass avocados', 'Orchard Lane', 'Produce', '48 ct case', 'case', 42.00, 'Low stock', '🥑', true),
  ('00000000-0000-4000-8000-000000000103', null, '00000000-0000-4000-8000-000000000001', 'Baby spinach', 'Field & Ferry', 'Produce', '4 × 2.5 lb bags', 'case', 31.25, 'Available', '🥬', true),
  ('00000000-0000-4000-8000-000000000104', null, '00000000-0000-4000-8000-000000000001', 'Lemons', 'Orchard Lane', 'Produce', '115 ct case', 'case', 36.75, 'Available', '🍋', true),
  ('00000000-0000-4000-8000-000000000201', null, '00000000-0000-4000-8000-000000000002', 'Fresh mozzarella', 'Little Dock', 'Dairy', '6 × 1 lb tubs', 'case', 39.00, 'Available', '🧀', true),
  ('00000000-0000-4000-8000-000000000202', null, '00000000-0000-4000-8000-000000000002', 'Barista oat milk', 'Morrow Oat', 'Dairy', '6 × 32 fl oz', 'case', 22.80, 'Available', '🥛', true),
  ('00000000-0000-4000-8000-000000000203', null, '00000000-0000-4000-8000-000000000002', 'Pasture-raised eggs', 'Sunny Nook', 'Dairy', '15 dozen flat', 'flat', 48.00, 'Low stock', '🥚', true),
  ('00000000-0000-4000-8000-000000000301', null, '00000000-0000-4000-8000-000000000003', 'Extra virgin olive oil', 'Golden Hour', 'Pantry', '4 × 1 gal jugs', 'case', 76.50, 'Available', '🫒', true),
  ('00000000-0000-4000-8000-000000000302', null, '00000000-0000-4000-8000-000000000003', 'All-purpose flour', 'Mill House', 'Pantry', '50 lb bag', 'bag', 24.25, 'Available', '🌾', true);
