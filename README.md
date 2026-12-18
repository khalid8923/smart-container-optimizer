# Smart Container Optimizer

**Which closed container shape uses the least material for a fixed volume?**
An interactive single-page calculus project comparing a **cube**, a **closed cylinder**, and a **sphere** at the same volume — with real 3D models, exact symbolic derivations, a ranked comparison, and copy / PDF / print reports.

<p align="center">
  <img src="docs/screenshots/desktop-hero.png" alt="Smart Container Optimizer — desktop hero with 3D cube, closed cylinder and sphere" width="100%" />
</p>

No login, no account, no dashboard. Open the page, type a volume, and everything is immediately usable on desktop or phone.

## Highlights

- **Fixed-volume calculator** — defaults to `333 cm³`; supports `cm³`, `ml`, and `liters`; validates as you type; switches units without changing the physical volume.
- **Three real 3D shapes** — Three.js geometry rendered through React Three Fiber and Drei: a cube with visible edges, a closed cylinder with both caps, and a sphere. Drag to rotate, use on-screen zoom controls, and see sizes scale with the volume. Scenes load lazily near the viewport, respect `prefers-reduced-motion`, pause offscreen, and fall back to static SVG illustrations when WebGL is unavailable.
- **Honest shape selection** — all three shapes are compared by default. Toggle individual shapes; the last selected shape is locked (so there is always a valid result). If only one shape is selected, the UI presents it as the best of one rather than inventing a percentage saving.
- **Optimization results** — winning shape badge, optimal dimensions, minimum surface area, verified volume, optimization status, and percentage comparison against the best option.
- **Comparison analytics** — KPI cards, ranked bar chart (Recharts), accessible data table, and a conclusion that adapts to the current selection.
- **Step-by-step mathematics** — expandable KaTeX derivations for the cube (two-variable optimization + Hessian test), the closed cylinder (second-derivative test), the sphere (fixed-volume candidate), and the exact comparison of all three shapes. The conclusion clearly separates the restricted three-shape result from the general isoperimetric theorem.
- **Exports** — Copy results to the clipboard, download an A4 PDF report generated in the browser (jsPDF with embedded DejaVu Sans), or use Print report / browser print with a dedicated print stylesheet.
- **Optional cloud saving** — an insert-only Supabase table can log anonymized optimization runs. It is **disabled and clearly labeled local-only** unless both public Supabase variables are configured. No fake success states.

## Reference example — `V = 333 cm³`

| Rank | Shape          | Optimal dimensions                  | Minimum surface area | vs. best |
| ---- | -------------- | ----------------------------------- | -------------------- | -------- |
| 1    | Sphere         | `r = 4.30 cm`                       | `232.33 cm²`         | Best     |
| 2    | Closed cylinder| `r = 3.76 cm`, `h = 7.51 cm`        | `265.96 cm²`         | `+14.5%` |
| 3    | Cube           | `x = y = z = 6.93 cm`               | `288.26 cm²`         | `+24.1%` |

These numbers are **computed at runtime** by the TypeScript math engine and formatted for display; they are not stored as final answers. Exact values behind the rounding are asserted in the unit tests, and every shape's volume is re-checked from its computed dimensions against the input volume.

Within this three-shape family the sphere always has the smallest surface area for every fixed `V > 0`, because `(36π)^(1/3) < (54π)^(1/3) < 216^(1/3)`. That restricted result is not the same as the general isoperimetric theorem, which the app cites as a separate classical result rather than claiming to prove it by differentiation.

## Screenshots

Screenshots were captured from the local production build in headless Chrome.

| Desktop | Mobile |
| --- | --- |
| ![Desktop results section](docs/screenshots/desktop-results.png) | ![Mobile optimizer and shape selector](docs/screenshots/mobile-shapes.png) |
| ![Desktop comparison analytics](docs/screenshots/desktop-comparison.png) | ![Mobile comparison analytics](docs/screenshots/mobile-comparison.png) |
| ![Desktop expanded derivation](docs/screenshots/desktop-mathematics.png) | ![Mobile expanded derivation](docs/screenshots/mobile-derivation.png) |
| ![Print report preview](docs/screenshots/print-report.png) | ![Mobile WebGL fallback](docs/screenshots/mobile-fallback-results.png) |

More captures — mobile menu, conclusion, no-WebGL fallback, and the print report — live in [`docs/screenshots/`](docs/screenshots/).

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) + React 19 + TypeScript (strict) |
| Styling | Tailwind CSS v4 entry point plus hand-authored design tokens and component styles in `src/app/globals.css` |
| 3D | Three.js, `@react-three/fiber`, `@react-three/drei` |
| Charts | Recharts |
| Math typesetting | KaTeX (static, trusted TeX strings; no user input reaches TeX) |
| Icons | Lucide React (SVG only — no emoji icons) |
| Validation | Zod |
| PDF | jsPDF with embedded DejaVu Sans / DejaVu Sans Bold |
| Optional cloud | `@supabase/supabase-js`, insert-only table with RLS |
| Tests | Vitest |

There is no Python backend and no server-side compute. The page is statically prerendered; all calculations, visualization, and exports run in the browser.

### Design system

The visual language follows the project brief:

- **Palette:** `#FFFFFF` dominant, Baby Blue `#D7EDFF`, Soft Blue `#B9DEFA`, Pastel Pink `#F8DCEB`, Light Peach `#FFE2C9`, Deep Navy `#20324A`, Secondary Text `#68778A` (with accessible ink variants for small text on tinted surfaces). Light theme only.
- **Typography:** Plus Jakarta Sans for headings and UI labels, Inter for body content, KaTeX for mathematics.
- **Layout:** one page, sections in order — header → hero → volume calculator and shape cards → optimization results → comparison analytics → mathematics → conclusion → footer.
- **Mobile-ready:** tested from 360 px to 1440 px wide; interactive targets are at least 44 × 44 px; no horizontal page overflow; long equations scroll inside their own containers.

## Quick start

**Requirements:** Node.js `>=22.12.0` and npm (developed with Node 26 on Windows).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables are needed — without Supabase configuration the app runs fully in local-only mode.

Production build locally:

```bash
npm run build
npm run start
```

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Create the production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run check` | `typecheck` → `lint` → `test` → `build` |

## How the math engine is organized

All math lives in independent TypeScript modules with no React or DOM dependencies:

| File | Responsibility |
| --- | --- |
| `src/lib/math/cuboid.ts` | Cube / cuboid closed-form optimization and volume verification |
| `src/lib/math/cylinder.ts` | Closed cylinder optimization (`h = 2r`) and verification |
| `src/lib/math/sphere.ts` | Sphere at fixed volume and verification |
| `src/lib/math/units.ts`, `validation.ts` | Unit normalization (`1 cm³ = 1 ml`, `1 L = 1,000 cm³`), input bounds, tolerance and error messages |
| `src/lib/optimization/engine.ts` | Runs the selected shapes, checks positivity/normalized volume, verifies each volume, builds the ranking |
| `src/lib/optimization/insights.ts` | Percentage differences, ranking, adaptive conclusions, scope statements |
| `src/lib/optimization/derivations.ts` | Symbolic derivation content shared by the on-screen accordions, print report, and PDF |
| `src/lib/optimization/format.ts` | Adaptive number formatting used across the UI and exports |
| `src/lib/export/` | Copy text, report data, jsPDF report (`pdf.ts`), derivation text |
| `src/lib/supabase/` | Public config validation, lazy client, insert payload, save call and error mapping |

Input rules enforced by the engine and UI:

- Volume must be a positive, finite number in `[0.001, 1,000,000,000] cm³` after unit normalization.
- Decimals with `.` or `,` are accepted; a European decimal comma is interpreted as a decimal separator, not a thousands separator.
- While the input is invalid, the last valid result stays visible with an inline error and a notice explaining that results still refer to the last valid volume; Calculate focuses the input, and Fix volume restores the draft.
- Every optimization status reflects whether the volume recomputed from the optimal dimensions matches the input volume within tolerance; the sphere is labeled as a fixed-volume candidate, the cylinder as a verified global minimum, and the cube as a verified local minimum.

## Project structure

```text
src/
  app/                     Next.js App Router entry, metadata, global CSS, icon
  components/
    charts/                Recharts bar chart and comparison section
    calculator/            Volume calculator, units, shape selector
    conclusion/            Final conclusion and scope panel
    hero/                  Hero section and header 3D launcher
    layout/                App shell, header, mobile menu, footer
    mathematics/           Expandable derivations
    optimization/          Results, result cards, export toolbar, cloud control
    print/                 Print-only report markup
    providers/             OptimizationProvider (single state + derived data)
    ui/                    MathTex, Toasts, ShapeGlyph, SectionHeading
    visualization/         Lazy ShapeCanvas, R3F scenes, WebGL detection, SVG fallback
  hooks/                   usePrefersReducedMotion, useActiveSection
  lib/                     Math, optimization, export, Supabase, formatting
  types/                   Shared TypeScript types
public/
  fonts/                   DejaVu Sans fonts embedded in generated PDFs (+ license)
supabase/
  migrations/              0001_optimization_runs.sql
docs/
  screenshots/             Captures from the local production build
```

## Optional Supabase cloud saving

Cloud saving is strictly optional. When it is not configured:

- The status pill reads **“Cloud saving · Local-only”**.
- The Save run button is disabled and a note explains that results stay in the browser.

When both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set to valid **public** values:

- The browser inserts one row per save into `public.optimization_runs`.
- Anonymous clients receive column-level `INSERT` only; there are no public read, update, or delete policies.
- The browser uses `.insert(payload)` without `.select()` and never asks for the row back.
- Requests time out after 15 seconds, and errors are mapped to human-readable messages — no fake successes.
- The Save button locks to “Run saved” for the current payload and unlocks when the volume or selected shapes change.

Full instructions, verification queries, and security notes are in [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md). The migration is at [`supabase/migrations/0001_optimization_runs.sql`](supabase/migrations/0001_optimization_runs.sql).

## Exports, PDF, and print

- **Copy results** — writes a plain-text summary (input, normalized volume, ranked shapes with dimensions, areas, verified volume, status, conclusion, and scope note) using the Clipboard API with a `execCommand` fallback and toast feedback.
- **Download PDF** — lazily loads jsPDF and fetches the DejaVu Sans fonts from `public/fonts/`. The generated A4 report includes the header, summary tiles, Best Choice panel, ranked results table, per-shape detail cards, all four derivations, the conclusion, scope note, and footer. The filename encodes the volume and unit, e.g. `smart-container-optimizer-333cm3.pdf`.
- **Print report** — calls the browser print dialog. `@media print` hides the interactive app shell and reveals a dedicated report layout sized for A4, using the same current results and derivations.

## Optional environment variables

Copy `.env.example` to `.env.local` and fill in values only if you want cloud saving:

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Only for cloud saving | Project URL, e.g. `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Only for cloud saving | Supabase **anon** JWT or `sb_publishable_...` key. Never a `service_role` or `sb_secret_...` key. |

These variables are inlined by Next.js at build time, so **rebuild / redeploy after changing them**.

## Verification performed in this workspace

The following checks were run locally against the final production build (Windows, Node 26, headless Chrome):

- `tsc --noEmit` — passed.
- `eslint .` — passed.
- `vitest run` — **7 test files, 96 tests passed**, covering math identities, unit conversion, validation boundaries, engine ranking and single-shape behavior, insights/conclusions, Supabase config/payload/error mapping, and real jsPDF generation with embedded fonts.
- `next build` — production build succeeded; `/` is statically prerendered.
- **Functional and interaction checks (Playwright):**
  - Default values, live recalculation, validation and fallback, min/max boundaries, unit switching preserving physical volume (`333 cm³` ↔ `0.333 L` ↔ `333 ml`), shape toggling / locked last shape / Compare all, expandable derivations, zoom and reset, reset restoration, anchor navigation and scrollspy, copy, PDF download, and print stylesheet.
  - Responsive audit at 360, 375, 390, 430, 768, 1024, and 1440 px plus phone-landscape (812×375) and 720×450 zoom-equivalent viewports: no horizontal overflow, no controls outside the viewport, no clipped derivations or card overflow, and every checked interactive target at least 44×44 px. A 360 px stress pass at maximum volume (`1,000,000,000 cm³`) confirmed tables and equations scroll inside their own containers.
- **Independent math verification:** a Python oracle (`mpmath` at 60 digits + `Decimal` half-up rounding) independently computed 13 volume cases (0.001 cm³ to 10⁹ cm³, ml and liters). The browser output matched it in **1,620/1,620** checks covering cards, dimensions, areas, KPIs, ranking rows, comparison table, chart label, conclusion, scope note, and the theorem, plus partial selections, unit conversions, invalid drafts/bounds, and cross-unit validity transitions.
- **PDF verification:** generated PDFs for `333 cm³` and `2 L` are valid 3-page A4 documents with embedded DejaVu Sans fonts; extracted text passed **93/93** checks for values, dimensions, deltas, formulas, derivations, branding, page footers, and absence of missing-glyph characters. Browser print-to-PDF output was also inspected page by page.
- **Accessibility:** axe-core across 14 UI states at desktop, tablet, and phone widths reported **0 violations**. Because axe cannot compute contrast over gradients, a separate gradient-aware contrast audit checked **24 states / 10,865 text elements / 8,940 gradient-background samples** with **0 failures** (tightest passing pair ≈ 4.6:1, above the 4.5:1 AA threshold). Keyboard focus indicators, skip link, semantics, ARIA labels, and reduced-motion behavior are included.
- **3D scenes (66 checks):** all 7 scenes mount lazily; mouse and touch drag rotate each one; on-screen zoom changes and resets the frame; two-finger pinch does not rotate or zoom; reduced-motion renders static frames; normal motion animates; WebGL context loss swaps in the static SVG fallback while the rest of the page stays functional; a no-WebGL browser gets static fallbacks everywhere. In headless Chrome with software WebGL (SwiftShader), the mobile results viewport rendered at roughly 57–60 fps in two runs, while one run showed a single long frame (~0.8 s) near the hero; these numbers reflect software-rendering contention and are **not** a measurement of real-device GPU performance.
- **Supabase behavior:** the unconfigured production build shows *Cloud saving · Local-only* with the Save button disabled and makes **zero** Supabase requests. A separate configured build pointed at a **local mock PostgREST server** passed **298/298** checks covering one insert-only `POST` per save with only the six granted columns, payload accuracy (including converted units and partial selections), save lock/unlock/re-lock, and honest mapped errors for RLS refusal, constraint failure, missing table, server error, network failure, and the 15-second timeout, with successful retry afterwards.

**Not performed in this workspace:** no public hosting (for example Vercel) was configured or deployed; no live Supabase project was created or connected (RLS, grants, and real row inserts were not exercised against a real database); no real phone/tablet hardware or physical screen reader was tested; and 3D performance was measured only in headless software rendering. Cloud saving is covered by unit tests, the local-only UI check, and the mock-server browser run. See [`DEPLOYMENT.md`](DEPLOYMENT.md) and [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) for the remaining setup steps.

## Documentation

- [`DEPLOYMENT.md`](DEPLOYMENT.md) — build, hosting, environment variables, and post-deploy checks.
- [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) — optional insert-only cloud saving setup and security model.
- [`docs/screenshots/`](docs/screenshots/) — production screenshots, print report preview, and sample browser-generated PDF.

## Scope and academic honesty

This is an **Advanced Calculus** bonus project. It compares exactly three shapes under a fixed enclosed volume:

1. Cube (representing the optimal rectangular box, derived with two-variable optimization and the second-derivative/Hessian test).
2. Closed cylinder including both circular caps (`h = 2r` at the optimum, verified with the second derivative).
3. Sphere, whose radius is fixed by the volume; it has no free shape parameter to optimize, so it is presented as a fixed-volume candidate.

The conclusion explicitly notes that the sphere's optimality among **all** closed surfaces is the classical isoperimetric theorem, which is cited rather than claimed to be proved by differentiating the sphere's volume formula.
