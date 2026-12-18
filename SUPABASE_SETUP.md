# Optional Supabase Setup — Insert-Only Cloud Saving

Smart Container Optimizer works fully without a backend. This guide is only needed if you want the **Save run** button in the results toolbar to append optimization runs to a Supabase database.

> **Status:** cloud saving is implemented and covered by unit tests. The configured browser flow (success, save lock/unlock, error mapping, 15-second timeout) was also verified against a local mock PostgREST server, and the default local-only experience was verified end to end. **No live Supabase project was created or connected while building this workspace.** Follow the steps below in your own Supabase project to enable it.

## What gets saved

Each successful save inserts one row into `public.optimization_runs`:

| Column | Source | Notes |
| --- | --- | --- |
| `id` | Database default (`gen_random_uuid()`) | Not insertable by the browser |
| `created_at` | Database default (`now()`) | Not insertable by the browser |
| `engine_version` | Database default (`'1.0.0'`) | Not insertable by the browser; the same version is also recorded inside `calculated_results` |
| `input_volume` | The number the visitor entered | Must be positive and finite |
| `volume_unit` | Selected unit: `cm3`, `ml`, or `l` | |
| `normalized_volume_cm3` | Unit-converted volume | Must be between `0.001` and `1,000,000,000` cm³ |
| `selected_shapes` | Array of selected shapes | 1–3 items from `cube`, `cylinder`, `sphere` |
| `winning_shape` | Shape with the smallest surface area | Must be one of the selected shapes |
| `calculated_results` | JSON snapshot of ranking, per-shape results, and a short insight | Must be a JSON object containing `ranking` and `shapes`, under 100 kB |

No personal information is collected, and there is no user identifier.

## Security model

The browser uses **only** a public anon / publishable key. The migration locks the table down so anonymous visitors can insert and nothing else:

- **Row Level Security is enabled** on `public.optimization_runs`.
- `PUBLIC`, `anon`, and `authenticated` are revoked from the table.
- `anon` receives **column-level `INSERT`** on `input_volume`, `volume_unit`, `normalized_volume_cm3`, `selected_shapes`, `winning_shape`, and `calculated_results` only. `id`, `created_at`, and `engine_version` stay database-controlled.
- There is **one policy**: `INSERT` for `anon` with `with check (true)`. Table constraints still validate every value.
- There are **no `SELECT`, `UPDATE`, or `DELETE` policies or grants** for `anon`. The app never calls `.select()` after inserting, so a successful save does not depend on reading the row back.
- The `authenticated` role is revoked entirely; this project has no accounts.
- The app rejects keys that look like secrets (`service_role` JWTs, `sb_secret_...`) before creating a client, and shows a disabled state with an explanation.

Rows are meant to be inspected from the Supabase dashboard (Table Editor or SQL Editor) or with a server-side `service_role` key that never ships to the browser.

### Trade-offs to understand

- This is an **anonymous insert-only log**, appropriate for an unauthenticated class project. There is no user auth, no rate limiting, and no server-side verification of the math inside `calculated_results`; a determined visitor with the public key could insert arbitrary rows that satisfy the table constraints.
- If you need stronger collection control, add a serverless endpoint / CAPTCHA / rate limit in front of the insert, or remove the insert policy after collecting submissions (see [Disabling or removing cloud saving](#disabling-or-removing-cloud-saving)).
- Treat the anon / publishable key as public. The real protection is RLS plus the narrow grants.

## Step 1 — Create a Supabase project

1. Sign in at [supabase.com](https://supabase.com) and create a project (any name/region; a free project is enough).
2. Wait until the database is ready.
3. Open the **SQL Editor** for that project.

## Step 2 — Apply the migration

Copy the full contents of [`supabase/migrations/0001_optimization_runs.sql`](supabase/migrations/0001_optimization_runs.sql) into a new SQL Editor query and **Run** it.

The migration is safe to re-run on the same schema: it uses `create table if not exists`, drops and recreates the named policy, and re-applies `revoke` / `grant`. Check the output for errors before continuing.

<details>
<summary>Show the migration (core statements; comments omitted — apply the file itself)</summary>

```sql
create extension if not exists pgcrypto;

create table if not exists public.optimization_runs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  engine_version text not null default '1.0.0'
    check (char_length(engine_version) between 1 and 32),
  input_volume double precision not null
    check (
      input_volume > 0
      and input_volume <> 'NaN'::double precision
      and input_volume <> 'Infinity'::double precision
    ),
  volume_unit text not null
    check (volume_unit in ('cm3', 'ml', 'l')),
  normalized_volume_cm3 double precision not null
    check (
      normalized_volume_cm3 >= 0.001
      and normalized_volume_cm3 <= 1000000000
      and normalized_volume_cm3 <> 'NaN'::double precision
    ),
  selected_shapes text[] not null
    check (
      cardinality(selected_shapes) between 1 and 3
      and selected_shapes <@ array['cube', 'cylinder', 'sphere']::text[]
    ),
  winning_shape text not null
    check (
      winning_shape in ('cube', 'cylinder', 'sphere')
      and winning_shape = any (selected_shapes)
    ),
  calculated_results jsonb not null
    check (
      jsonb_typeof(calculated_results) = 'object'
      and calculated_results ? 'ranking'
      and calculated_results ? 'shapes'
      and pg_column_size(calculated_results) < 100000
    )
);

create index if not exists optimization_runs_created_at_idx
  on public.optimization_runs (created_at desc);

alter table public.optimization_runs enable row level security;

revoke all on table public.optimization_runs from public;
revoke all on table public.optimization_runs from anon;
revoke all on table public.optimization_runs from authenticated;

grant usage on schema public to anon;

grant insert (
  input_volume,
  volume_unit,
  normalized_volume_cm3,
  selected_shapes,
  winning_shape,
  calculated_results
) on table public.optimization_runs to anon;

drop policy if exists "Anonymous visitors can insert optimization runs"
  on public.optimization_runs;

create policy "Anonymous visitors can insert optimization runs"
  on public.optimization_runs
  as permissive
  for insert
  to anon
  with check (true);
```

</details>

If you use the Supabase CLI with a linked project, this file already lives in the standard `supabase/migrations/` layout and can be applied through your normal migration workflow instead of copy/paste. The SQL Editor route needs no CLI or local Docker.

### Confirm the schema and grants

Run this in the SQL Editor:

```sql
-- RLS should be enabled
select relname, relrowsecurity
from pg_class
where oid = 'public.optimization_runs'::regclass;

-- Exactly one INSERT policy for {anon}
select policyname, cmd, roles, with_check
from pg_policies
where schemaname = 'public' and tablename = 'optimization_runs';

-- Expected: 6 INSERT rows for anon and nothing for authenticated/PUBLIC
select grantee, column_name, privilege_type
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'optimization_runs'
  and grantee in ('anon', 'authenticated', 'PUBLIC')
order by grantee, privilege_type, column_name;
```

You should see the six allowed columns with `INSERT` for `anon` only. If you see `SELECT`, `UPDATE`, `DELETE`, or table-level `ALL` grants for `anon`, re-check that the migration ran completely.

## Step 3 — Copy the Project URL and public key

In the Supabase dashboard, open the project's API / client keys settings (menu names vary slightly between dashboard versions).

You need:

1. **Project URL** — looks like `https://<project-ref>.supabase.co`
2. **A public client key** — either:
   - a **publishable key** beginning with `sb_publishable_...`, or
   - the legacy **`anon` public JWT** whose payload contains `"role": "anon"`.

The app accepts either format. It rejects `service_role` JWTs, keys beginning with `sb_secret_`, malformed values, and non-HTTPS URLs (HTTP is allowed only for `localhost`/`127.0.0.1`).

> **Never** place a `service_role` key, `sb_secret_...` key, database password, or any other secret in `NEXT_PUBLIC_*` variables. Those values are bundled into JavaScript delivered to every visitor.

## Step 4 — Configure environment variables

### Local development

Create `.env.local` in the project root (it is ignored by git):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=replace-with-your-anon-or-publishable-key
```

Replace both placeholders with real values from your project. Do not wrap values in quotes unless your environment requires it; `.env.local` is read by Next.js automatically.

Restart `npm run dev`.

### Production hosting (e.g. Vercel)

Add the same two variables in the hosting project's environment settings (see [`DEPLOYMENT.md`](DEPLOYMENT.md)). Because Next.js inlines `NEXT_PUBLIC_*` variables at build time, **rebuild or redeploy after adding or changing them**.

## Step 5 — Verify in the app

1. Open the app in a browser.
2. Scroll to **Optimization Results** and look at the cloud area of the results toolbar:
   - Configured successfully: status pill **“Cloud saving · Connected”**, a shield marker **“Insert-only”**, an enabled **Save run** button, and the note *“Anonymous insert-only access — the browser cannot read, update, or delete saved runs.”*
   - Not configured: **“Cloud saving · Local-only”** and a disabled button whose note explains that results stay in the browser.
3. Click **Save run** once.
   - Success: toast *“Run saved to the cloud (anonymous insert).”*, button label **“Run saved”**, pill **“Cloud saving · Run saved”**, and the button stays locked for the same input + selection.
   - Change the volume or shape selection: the button unlocks so the new run can be saved.
   - Failure: an error message appears in the note area (red text) and an error toast appears; the button becomes **“Try saving again”**. No success state is shown.

## Step 6 — Verify the saved row

In the Supabase dashboard, open **Table Editor → `optimization_runs`**, or run in the SQL Editor:

```sql
select
  id,
  created_at,
  engine_version,
  input_volume,
  volume_unit,
  normalized_volume_cm3,
  selected_shapes,
  winning_shape,
  calculated_results
from public.optimization_runs
order by created_at desc
limit 10;
```

For the default input (`333 cm³`, all shapes selected) a saved row should contain:

- `input_volume = 333`, `volume_unit = 'cm3'`, `normalized_volume_cm3 = 333`
- `selected_shapes = {cube,cylinder,sphere}`
- `winning_shape = 'sphere'`
- `calculated_results->'ranking'` with three entries, sphere first
- `calculated_results->'shapes'` with dimensions and verified volumes for all three shapes

The SQL Editor runs with owner/dashboard privileges, so it can read rows even though anonymous browser clients cannot.

## Step 7 — Optional: confirm anonymous reads are blocked

With the migration applied, a browser-style request using only the anon key must not return rows. For example, from a terminal with the two environment variables exported:

```bash
curl -i "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/optimization_runs?select=*" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_ANON_KEY" \
  -H "Authorization: Bearer $NEXT_PUBLIC_SUPABASE_ANON_KEY"
```

Expected: an error response (typically `401`/`403` permission denied), or an empty data set depending on PostgREST configuration — **never row data**. If rows are returned, the grants or policies are too broad; re-run the migration and inspect the queries from Step 2.

The same applies to `PATCH`/`DELETE` requests with the anon key: they must fail.

## Save error messages

Failures are mapped in `src/lib/supabase/save.ts`; success is only reported when Supabase returns no error.

| Condition | Message shown |
| --- | --- |
| Database code `42501` or a row-level security / permission denied error | *Cloud saving was refused by the database. Check the table grants and insert policy.* |
| Check/not-null/cast error (`23514`, `23502`, `22P02`) | *The cloud database rejected this run because its data failed validation.* |
| Table does not exist (`42P01`) | *The optimization_runs table does not exist yet. Apply the Supabase migration first.* |
| Missing table in schema cache (`PGRST205` or “could not find the table”) | *The optimization_runs table was not found. Apply the Supabase migration first.* |
| Network/fetch failure | *Could not reach the cloud service. Check your connection and try again.* |
| No response within 15 seconds | *The cloud service took too long to respond. Please try again.* |
| Any other error | *The run could not be saved to the cloud. Please try again.* |
| Client not configured (e.g. key rejected while loading) | *Cloud saving is not configured for this deployment.* |

## Troubleshooting

| Symptom in the UI | Meaning | What to check |
| --- | --- | --- |
| “Cloud saving · Local-only” with *not configured in this deployment* | Neither variable is present in the built bundle | Add both variables, then restart dev or rebuild/redeploy |
| *Only partially configured* | Exactly one variable is set | Set both, or clear both for local-only mode |
| *Key is not a public anon or publishable key* | A secret/invalid key was supplied or the key failed format validation | Use the anon JWT or `sb_publishable_...` key; avoid whitespace/line breaks |
| *URL is invalid* | URL is not a valid `http(s)://` origin or uses HTTP for a non-local host | Use the full `https://<project-ref>.supabase.co` URL |
| Pill says Connected but Save fails with “refused by the database” | App reached PostgREST, but insert was rejected | Re-apply the migration, check the Step 2 grant/policy queries |
| Pill says Connected but Save fails with “table does not exist” | Migration not applied to the project the URL points to, or the URL/key belong to different projects | Confirm both values come from the same Supabase project |
| Save fails with “could not reach the cloud service” | Network, ad blocker, or incorrect project URL | Check the URL and network tab; confirm the project is active |
| Nothing happens when clicking Save run | Button is disabled | Check the pill/note: local-only, saving in progress, or already saved for this payload |

## Disabling or removing cloud saving

- **Temporarily:** remove both `NEXT_PUBLIC_SUPABASE_*` variables from the build environment and redeploy. The app returns to local-only mode.
- **Stop anonymous inserts while keeping existing rows:** run in the SQL Editor:

  ```sql
  drop policy if exists "Anonymous visitors can insert optimization runs"
    on public.optimization_runs;
  revoke insert on table public.optimization_runs from anon;
  ```

  Revoking `INSERT` at the table level also revokes the matching column-level privileges. The insert policy is dropped as well, so inserts are blocked twice over while existing rows stay readable from the dashboard.

  The app's Save run button may still be enabled if the env vars stay configured, but every attempt will fail honestly with a refusal message.
- **Delete all saved data:** drop the table with `drop table public.optimization_runs;` (or delete rows from the Table Editor) and remove the env vars.

## What is verified without a live project

The repository's unit tests (`src/lib/supabase/*.test.ts`) verify:

- config parsing and key classification (missing, incomplete, invalid URL, invalid key, secret/service-role rejection, publishable and anon JWT acceptance),
- insert payload shape and omission of `id`/`created_at`/`engine_version`,
- the save function never calls `.select()`, returns honest failures, and maps timeout, network, RLS, validation, and missing-table errors.

A configured production build (`NEXT_PUBLIC_SUPABASE_URL` pointing at a local mock PostgREST server, with a `sb_publishable_...` test key) was also exercised in headless Chrome. Verified in the browser:

- initial *Cloud saving · Connected* pill with the *Insert-only* marker and an enabled *Save run* button;
- one `POST /rest/v1/optimization_runs` per save with an empty query string, no `select` / representation request, only the six granted insert columns, valid `apikey` and `Authorization: Bearer` headers, and a payload whose ranking, dimensions, areas, and verification fields match the math engine;
- the *Run saved* lock, unlocking on volume/unit/shape changes, automatic re-locking when the payload returns to the last saved run, and no requests sent by those state changes;
- honest mapped errors for RLS refusal (`42501`), check-constraint failure (`23514`), missing table (`PGRST205`), server error (`500`), network failure, and the 15-second timeout — each leaving local results intact and the button enabled as *Try saving again*, followed by successful retry;
- dynamic payload changes: liters input `0.333 L` (payload `input_volume: 0.333`, `volume_unit: "l"`, `normalized_volume_cm3` ≈ `333`) and a two-shape selection (`selected_shapes: ["cylinder","sphere"]`, two ranking entries, updated insight).

The mock server cannot validate real database grants, constraints, or RLS, and the unconfigured production build was verified to stay local-only with the Save button disabled and no Supabase network requests. Connecting to a real Supabase project, applying the migration to a live database, and observing an actual row insert are steps you perform with your own credentials; they were not performed in this workspace.
