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
2. In the Supabase SQL editor, run `supabase/schema.sql`, then `supabase/seed_incidents.sql`, then `supabase/seed_area_baseline.sql` (real SAPS data, built by `scripts/build-saps.js`).
3. Re-run `seed_incidents.sql` just before the demo. Its times are relative to `now()`.

To regenerate the sample seed: `bun scripts/gen-seed.js > supabase/seed_incidents.sql`.

## Live map and search

The tourist **Map** tab uses **Leaflet** with **OpenStreetMap** street tiles (no API key, attribution shown), limited to the City of Cape Town. CARTO's basemaps were tried first but now require an API key. Place search uses **OpenStreetMap Nominatim**, bounded to Cape Town.

- **Search behaviour:** the app searches after a 700 ms pause or on Enter, waits at least 1.1 s between calls and caches results, to stay within Nominatim's 1 request per second policy. Only the typed text is sent.
- **Attribution:** shown on the map, as both providers require.
- **Offline:** if tiles fail to load or the device is offline, the map falls back to the built-in SVG map, and search falls back to the 5 CapeSafe areas plus the police stations, so there is no blank screen on stage.
- **After a search:** the map flies to the place. The card shows the **nearest SAPS police station** with its real figures, and the area tips if a CapeSafe area is within 2 km.
- **Swapping providers:** the tile and search URLs live in `src/components/LiveMap.jsx` and `src/lib/places.js`. For heavy production traffic, change them to a keyed provider such as MapTiler.

## Real crime data (SAPS)

The police figures are built from the official **SAPS quarterly crime statistics**, station level (saps.gov.za → Services → Crime Stats). The list and locations of the City's police stations come from the City of Cape Town GIS (Safety_Security MapServer, layer 7).

```sh
bun scripts/fetch-stations.js                 # -> public/data/cpt_stations.json (63 stations)
# Download the quarterly *_WEB.xlsx files into data-raw/ (git-ignored), e.g. all 4 quarters of
# 2025/26 + the latest quarter. Each file has 5 years of monthly counts for its quarter.
bun scripts/build-saps.js data-raw/*.xlsx     # -> supabase/seed_area_baseline.sql,
                                              #    public/data/cpt_summary.json, cpt_monthly_<station>.csv
```

**What the build produces:**
- **The 12-month period:** the latest 12 months that also have the 12 months before them, for the change %. Currently **Apr 2025 – Mar 2026 vs Apr 2024 – Mar 2025**: 73,120 tourist-relevant crimes metro-wide, −8.4%.
- **What "tourist-relevant" counts:** common robbery + robbery with aggravating circumstances + theft out of or from a motor vehicle + carjacking + all theft not mentioned elsewhere.
- **Caveats, also shown on screen:** the figures count all victims, not only tourists. There is no openly licensed precinct boundary data, so precincts are represented by their police station, with nearest-station lookup on the map.
- **Refreshing:** re-run both scripts when SAPS publishes a new quarter.

## Demo script

1. Open the app. You see the Welcome briefing, then "Got it" takes you to Home.
2. Map → tap **Lion's Head** → "See tips for this area".
3. "Report a crime here" → Robbery → Trail mugging → Send. You get a `CS-XXXXX` number and **"Linked to 2 similar reports"**.
4. On the dashboard (open beforehand), the report appears live and a toast fires. Lion's Head joins the possible syndicates, and the badge goes from 1 to 2.

## How syndicate detection works

`findClusters()` in `src/lib/api.js`: **3 or more reports with the same `method` + `area` in the last 7 days** count as a possible syndicate. SOS alerts and "other" never cluster.
The sample data plants 5 Lion's Head trail muggings, with only 2 inside the 7-day window. That's why Sarah's report is the one that creates the signal live.

**My cases:** for the demo every browser starts as Sarah (device id `demo-sarah`, see `deviceId()` in `src/lib/api.js`), so the Cases screen shows her 4 earlier sample cases, one at each stage, plus anything sent from that browser. They are chosen so they never join a syndicate cluster.

## Dependency safety

There are exactly 8 packages, all pinned: the original 7 plus **Leaflet 1.9.4** for the live map. Leaflet was approved as an exception; it has zero dependencies and was released in May 2023. `bunfig.toml` enforces `minimumReleaseAge = 7 days` and `exact = true`, and `trustedDependencies: []` stops install scripts from running. Never `bun add` or `bun update`. Install only with `--frozen-lockfile`.
