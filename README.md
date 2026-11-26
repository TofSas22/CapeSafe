# CapeSafe

Tourist-safety MVP for the Cape Town Tourism hackathon (City of Cape Town only).
It has two surfaces on one database: the **tourist app** (`#/`) and the **Cape Town Tourism dashboard** (`#/dashboard`).

## Run

```sh
bun install --frozen-lockfile
bun run dev        # http://localhost:5173  (dashboard: /#/dashboard)
bun run build
```

Without `.env` the app runs in **demo mode**. Its sample data is held in memory, and reports sync live between tabs of the same browser. For a phone + laptop demo, use Supabase:

1. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Use the anon key only, never `service_role`.
2. In the Supabase SQL editor, run `supabase/schema.sql`, then `supabase/seed_incidents.sql`, then `supabase/seed_area_baseline.sql` (from the data pack).
3. Re-run `seed_incidents.sql` just before the demo. Its times are relative to `now()`.

To regenerate the sample seed: `bun scripts/gen-seed.js > supabase/seed_incidents.sql`.

## Real SAPS data pack (not yet installed)

The starter zip and `capesafe-real-data.zip` weren't available when this was built. Until they are added, the police cards, the precinct map and the monthly trend show "not installed" notes. The app itself works. Copy these from the data pack:

| File | Goes to |
|---|---|
| `seed_area_baseline.sql` | `supabase/` (the table itself is already defined in `schema.sql`) |
| `cpt_police_precincts.geojson` | `public/data/` |
| `cpt_summary.json` | `public/data/` (needs a `city_totals` object; precincts under `precincts`) |
| `cpt_monthly_*.csv` | `public/data/`. `monthlyTrend()` in `src/lib/sapsData.js` expects `cpt_monthly_<station_slug>.csv`, e.g. `cpt_monthly_sea_point.csv`. Adjust it there if the pack names them differently. |

Precinct names are matched case-insensitively against `area_baseline.station`. The GeoJSON name property is detected from `station`, `name`, `COMPNT_NM` and similar keys (`src/components/PrecinctMap.jsx`).

## Demo script

1. Open the app. You see the Welcome briefing, then "Got it" takes you to Home.
2. Map → tap **Lion's Head** → "See tips for this area".
3. "Report a crime here" → Robbery → Trail mugging → Send. You get a `CS-XXXXX` number and **"Linked to 2 similar reports"**.
4. On the dashboard (open beforehand), the report appears live and a toast fires. Lion's Head joins the possible syndicates, and the badge goes from 1 to 2.

## How syndicate detection works

`findClusters()` in `src/lib/api.js`: **3 or more reports with the same `method` + `area` in the last 7 days** count as a possible syndicate. SOS alerts and "other" never cluster.
The sample data plants 5 Lion's Head trail muggings, with only 2 inside the 7-day window. That's why Sarah's report is the one that creates the signal live.

## Dependency safety

There are exactly 7 packages, all pinned. `bunfig.toml` enforces `minimumReleaseAge = 7 days` and `exact = true`, and `trustedDependencies: []` stops install scripts from running. Never `bun add` or `bun update`. Install only with `--frozen-lockfile`.
