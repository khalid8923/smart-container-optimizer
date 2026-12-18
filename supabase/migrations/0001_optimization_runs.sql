-- Smart Container Optimizer — optional cloud saving
-- Migration 0001: insert-only table for anonymous optimization runs.
--
-- Security model
--   * The browser uses the public anon / publishable key only.
--   * `anon` receives column-level INSERT privileges and nothing else.
--   * Row Level Security allows INSERT only — there are no SELECT, UPDATE, or
--     DELETE policies, so anonymous visitors can never read runs back.
--   * `authenticated` is revoked entirely: this app has no accounts.
--   * Inspect saved rows from the Supabase dashboard (Table Editor / SQL) or
--     with a server-side service_role key that never ships to the browser.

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

comment on table public.optimization_runs is
  'Anonymous, insert-only log of optimization runs from Smart Container Optimizer. Public clients have INSERT on selected columns only; reads happen in the Supabase dashboard.';
comment on column public.optimization_runs.calculated_results is
  'Snapshot of the computed ranking, shape results, and short insight produced by the browser math engine.';

-- Helpful for dashboard/export queries ordered by recency.
create index if not exists optimization_runs_created_at_idx
  on public.optimization_runs (created_at desc);

-- Lock the table down first, then grant the narrowest possible access.
alter table public.optimization_runs enable row level security;

revoke all on table public.optimization_runs from public;
revoke all on table public.optimization_runs from anon;
revoke all on table public.optimization_runs from authenticated;

grant usage on schema public to anon;

-- Column-level INSERT only. `id`, `created_at`, and `engine_version` are
-- intentionally excluded so they can only be filled by database defaults.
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
