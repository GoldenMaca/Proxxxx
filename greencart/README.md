# GreenCart

GreenCart is an MVP planning tool for independent restaurants and food trucks.
Supplier names, catalog items, prices, and availability are fictional demo
information. It does not connect to distributors, create live quotes, or submit
orders. Carts can be exported as CSV or marked as ordered in the workspace's
in-app history only.

## Prerequisites

- Node.js 20.9 or newer
- npm
- A Supabase project for accounts and shared workspaces (optional for the local
  sample workspace)

## Environment variables

Copy `.env.example` to `.env.local` and set the public project URL and anon key:

```sh
cp .env.example .env.local
```

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Only the Supabase project's public anon key belongs in this browser app. Never
add a service-role key to `NEXT_PUBLIC_*` variables or browser code.

Without these variables, GreenCart opens an interactive sample workspace. Its
changes are stored only in the current browser and are not shared or protected
by Supabase. The sign-in and sign-up forms remain visible but are disabled until
Supabase is configured. With Supabase enabled, real account access is the primary
path and the demo remains available as a separate option.

## Database setup

In the Supabase dashboard, open **SQL Editor** and run the migrations in order:

1. [`supabase/migrations/202612100001_initial_schema.sql`](./supabase/migrations/202612100001_initial_schema.sql)
2. [`supabase/migrations/202612100002_workspace_accounts_and_order_cancellation.sql`](./supabase/migrations/202612100002_workspace_accounts_and_order_cancellation.sql)

They create workspace, membership, catalog, cart, saved-list, notification,
invite, and in-app order-history tables; signup and invitation functions;
fictional catalog seed data; and Row Level Security policies. Business data is
scoped by `workspace_id`. Each workspace represents one business, and an
account can belong to or create multiple workspaces.

Set Supabase **Authentication → URL Configuration** to the local app origin
(for example `http://localhost:3010`) and allow these redirect paths:

- `http://localhost:3010/businesses`
- `http://localhost:3010/auth/callback`
- `http://localhost:3010/reset-password`

For production, add the deployed app's matching origins and paths. New accounts
create an Owner workspace from the business name and type provided at signup.
Owners can invite a teammate by email. Supabase Auth sends a sign-in link; the
invitation is accepted only when the signed-in email matches the invite. Set up
email delivery in Supabase Auth (use a verified SMTP provider for production).
Owners can choose whether the in-app cancellation window is 30 or 60 minutes.
This only cancels GreenCart's “Marked as ordered” record; it cannot cancel an
order with a supplier.

## Local development

From this directory:

```sh
npm install
npm run dev -- --port 3010
```

Visit [http://localhost:3010](http://localhost:3010) for the GreenCart mission
and plans. Sign in or create an account at `/login`. Use the interactive local
workspace without Supabase, or create an account when credentials and Supabase
email delivery are configured. After signing in, `/businesses` lets you choose
an existing business or add another one.

## Tests and checks

```sh
npm test
npm run typecheck
npm run build
```

The tests cover cart arithmetic and CSV export, dashboard authentication
protection, and the workspace RLS policy definitions.

## Deployment

Deploy this directory as a Next.js application (for example, on Vercel). Set
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the hosting
provider's environment settings before the production build, run the SQL
migration against the production Supabase project, and configure Supabase Auth
redirect URLs for the deployed domain. Do not expose a service-role key in the
application.

## MVP boundaries

- Catalog prices and stock statuses are fictional examples, not live supplier
  data or quotes.
- Export and “Mark as ordered” record user actions in this workspace; no
  purchase request is transmitted. The cancellation window only affects the
  in-app order record.
- Recurrence stores a reminder cadence for a saved list. Reminders are review
  prompts only; no draft or purchase is created automatically.
- Substitutes are suggestions that require a person's explicit choice.
- Plan prices and tiers are proposals. The purchase page's card fields are a
  nonfunctional preview: never enter real card details. No card data is sent or
  stored, and subscription access is not active.
