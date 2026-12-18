# Deployment Guide

Smart Container Optimizer is a standard Next.js 16 application with no backend of its own. The whole page is statically prerendered and all math, 3D rendering, and exports run in the visitor's browser.

> **Status:** the production build and runtime behavior were verified locally (`next build` + `next start`). **No public hosting provider has been configured or deployed from this workspace.** The steps below describe how to publish it yourself.

## 1. Requirements

- Node.js `>=22.12.0` (the project was developed and tested on Node 26, Windows).
- npm (or another package manager if you adjust the lockfile).
- Outbound network access during build: `next/font/google` downloads Plus Jakarta Sans and Inter at build time, and `npm install` fetches packages.
- A modern browser with WebGL for the full 3D experience. Without WebGL, the app automatically renders static SVG fallbacks.

No environment variables are required. The app defaults to local-only mode.

## 2. Build and run locally

```bash
npm install
npm run check   # typecheck + lint + vitest + production build
npm run start   # serves the production build on http://localhost:3000
```

Or run the scripts individually:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run start
```

The production build output (`next build`) is expected to show `/` as static (`○`) alongside `/_not-found` and `/icon.svg`.

To preview the production server on a specific port/host:

```bash
npx next start -p 3000 -H 127.0.0.1
```

## 3. Environment variables (optional)

Cloud saving is the only feature that uses environment variables. Leave them unset for local-only mode.

| Variable | Required | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Supabase project URL, e.g. `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Supabase **anon** JWT or `sb_publishable_...` key |

Rules:

- Set **both** variables to enable cloud saving; setting only one keeps cloud saving disabled with an explanatory message.
- Use only a public key. The app rejects keys that look like `service_role` or `sb_secret_...` and disables cloud saving for safety.
- Both variables are `NEXT_PUBLIC_*`, so Next.js inlines them into the client bundle at **build time**. After changing them, restart the dev server or rebuild/redeploy the production app. Merely changing environment variables on a running server will not update the browser bundle.
- Never commit `.env`, `.env.local`, or deployment secrets. `.gitignore` already excludes local environment files while keeping `.env.example`.

For the database side — creating the insert-only table and policies — follow [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md). Apply the migration **before** enabling the variables.

## 4. Deploy to Vercel

Vercel is the most direct host for a Next.js App Router project. These steps are a guide; they were not executed from this workspace.

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the default framework preset (**Next.js**) and root directory (`./`). The project uses `npm run build`; install runs with npm and respects `package.json`'s `engines` (`node >=22.12.0`). You can pin Node 22.x or newer in the project settings if your account default is older.
4. Optionally add environment variables under **Settings → Environment Variables** for the environments where cloud saving should be active:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   Use the public anon / publishable key only.
5. Deploy. The build runs the type check as part of `next build`.
6. After the first deployment, complete the **Post-deploy verification** checklist below. If you add Supabase variables later, trigger a new deployment so the client bundle is rebuilt.

No authentication, secrets, server functions, cron jobs, or extra routes are needed for the core app.

## 5. Alternative: any Node host

The app can run on any platform that can execute a Next.js production server:

```bash
npm ci
npm run build
npm run start          # defaults to port 3000; pass -p or set PORT as your host expects
```

Requirements:

- Forward HTTPS traffic to the app; clipboard access and some browser APIs work best in a secure context.
- Serve the `public/` assets and the `.next/` build output through `next start` — do not upload only the `public/` folder.
- Set the optional environment variables at **build** time.
- The host must be able to reach `fonts.googleapis.com` during the build if Google Fonts are not cached.

This repository does not include a Dockerfile, static export configuration, or platform-specific adapter. Everything the page needs at runtime is already statically prerendered, but client-side JS is required for the calculator, 3D scenes, chart, and exports.

## 6. Post-deploy verification

Run these checks against the public URL:

1. **No authentication wall** — the page loads directly at `/` on desktop and mobile; there is no login or onboarding.
2. **Reference values** — default volume `333 cm³` shows Sphere `232.33 cm²` as Best Choice, Closed Cylinder `265.96 cm²` (`+14.5%`), Cube `288.26 cm²` (`+24.1%`), and three verified volumes of `333.00 cm³`.
3. **Calculator** — change the volume (e.g. `1000`) and confirm live recalculation; try units `cm³`, `ml`, and `liters` and confirm the physical volume is preserved; enter an invalid value and confirm the inline error, last-valid fallback note, and Fix volume recovery.
4. **Shape selection** — deselect shapes, confirm the last one cannot be deselected and Compare all re-enables all three.
5. **3D and motion** — scroll through hero, shape cards, and results to confirm WebGL scenes mount lazily; drag to rotate; zoom with the controls. Check with reduced motion enabled in the OS and, optionally, with WebGL disabled to see the SVG fallbacks.
6. **Exports** — Copy results shows a toast; Download PDF saves a valid PDF with the current numbers and derivations; Print report opens the print dialog and produces a clean A4 report.
7. **Responsive** — check at least 360/375/390 px phone widths, a tablet width, and desktop. Confirm no horizontal scrollbar, no clipped equations, and controls are easy to tap.
8. **Cloud saving (only if configured)** — the results toolbar should show **“Cloud saving · Connected”** with the **Insert-only** marker and an enabled Save run button. Save once, then confirm the row appears in the Supabase Table Editor (`public.optimization_runs`). If configuration is absent or invalid, the pill should read **“Cloud saving · Local-only”** and the button must stay disabled.
9. **Browser console** — no unexpected errors during normal use. (Recharts can emit an initial zero-size measurement warning during hydration; investigate anything beyond that.)

## 7. Rollback and environment changes

- **Vercel:** promote the previous successful deployment from the Deployments view; rollback does not require a rebuild.
- **Environment variable changes:** update the values in the host and redeploy, because `NEXT_PUBLIC_*` values are inlined at build time.
- **Disable cloud saving quickly:** remove `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` and redeploy; the UI returns to the honest local-only state. You can also revoke the `anon` insert grant in Supabase — see `SUPABASE_SETUP.md`.
- **Instructor link:** once deployed, anyone with the URL can use everything without creating an account.

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Build fails while fetching fonts | No network access to Google Fonts | Build in an environment with network access, or configure a self-hosted font setup and update `src/app/layout.tsx` accordingly |
| UI still shows “Local-only” after adding env vars | Values were added after the build or only to the wrong environment | Rebuild/redeploy with the variables present; for local dev, restart `npm run dev` |
| UI says cloud saving is “partially configured” | Only one of the two variables is set | Set both or neither |
| UI says the key is not a public anon/publishable key | A `service_role` JWT, `sb_secret_...` key, or malformed value was supplied | Replace it with the Supabase anon / publishable key and rebuild |
| Save fails with “refused by the database” | Migration grants/policies missing or modified | Re-apply `supabase/migrations/0001_optimization_runs.sql` in the Supabase SQL editor |
| Save fails with “table does not exist” | Migration not applied to this project | Apply the migration; confirm `public.optimization_runs` exists |
| Copy fails | Clipboard unavailable in an insecure context or blocked by browser permissions | Serve over HTTPS or use Print report / Download PDF |
| 3D models show as static illustrations | WebGL unavailable/disabled or blocked in the browser | Expected fallback behavior; use a WebGL-capable browser for interactive 3D |
| Recharts warning about width/height 0 on load | Responsive chart measured before layout settles | Harmless if it appears once at load; verify charts render after first paint |
