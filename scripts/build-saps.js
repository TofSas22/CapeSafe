// Builds the REAL police data files from official SAPS quarterly crime statistics.
// Usage: bun scripts/build-saps.js data-raw/*.xlsx
//   Input: SAPS "<year>_-_<n>_Quarter_WEB.xlsx" files from saps.gov.za/services/crimestats.php.
//   Each file holds monthly counts per station per crime for one quarter across 5 years, so
//   several quarterly files together give a continuous monthly series.
// Writes: supabase/seed_area_baseline.sql, public/data/cpt_summary.json, public/data/cpt_monthly_<station>.csv
// Reads .xlsx with the system `unzip` command and a small regex cell reader (no xlsx package).

const ROOT = new URL('..', import.meta.url).pathname
const TOURIST = { // area_baseline column -> SAPS crime category (tourist_relevant_total = sum of these)
  common_robbery: 'Common robbery',
  armed_robbery: 'Robbery with aggravating circumstances',
  theft_from_vehicle: 'Theft out of or from motor vehicle',
  carjacking: 'Carjacking',
  other_theft: 'All theft not mentioned elsewhere',
}
const OTHER = { contact_crime: 'Contact crime (Crimes against the person)', serious_crime_17: '17 Community reported serious Crime' }
const WANTED = new Set([...Object.values(TOURIST), ...Object.values(OTHER)])
// The app's 5 zones map to these precincts (see src/data/zones.js).
const TOURIST_PRECINCTS = new Set(['Cape Town Central', 'Table Bay Harbour', 'Sea Point', 'Camps Bay', 'Nyanga'])

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')
const unzip = (file, part) => {
  const p = Bun.spawnSync(['unzip', '-p', file, part], { maxBuffer: 1 << 30 })
  if (p.exitCode !== 0) throw new Error(`unzip failed for ${file}:${part}`)
  return p.stdout.toString()
}
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
// Excel serial date -> 'YYYY-MM'
const colIndex = (c) => [...c].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0)
const month = (serial) => new Date(Date.UTC(1899, 11, 30) + serial * 86400000).toISOString().slice(0, 7)

const stations = await Bun.file(`${ROOT}public/data/cpt_stations.json`).json()
const byKey = new Map(stations.map((s) => [norm(s.station), s]))
const counts = new Map() // station -> category -> month -> count

function readFile(file) {
  // Find the "RAW Data" sheet through workbook.xml + its relationships.
  const wb = unzip(file, 'xl/workbook.xml')
  const rid = wb.match(/<sheet [^>]*name="RAW Data"[^>]*r:id="([^"]+)"/)?.[1]
  const target = unzip(file, 'xl/_rels/workbook.xml.rels').match(new RegExp(`Id="${rid}"[^>]*Target="([^"]+)"`))?.[1]
    ?? unzip(file, 'xl/_rels/workbook.xml.rels').match(new RegExp(`Target="([^"]+)"[^>]*Id="${rid}"`))?.[1]
  if (!target) throw new Error(`${file}: no "RAW Data" sheet`)
  const strings = [...unzip(file, 'xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => decode(m[1]))
  const sheet = unzip(file, 'xl/' + target.replace(/^\/?xl\//, ''))
  const cellRe = /<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(?:<f>[\s\S]*?<\/f>)?(?:<v>([^<]*)<\/v>)?[\s\S]*?<\/c>)/g

  let months = null // column -> 'YYYY-MM', from the header row
  let rows = 0
  for (const r of sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const d = {}
    for (const [, col, attrs, v] of r[1].matchAll(cellRe)) {
      if (v === undefined) continue
      d[col] = /t="s"/.test(attrs) ? strings[+v] : v
    }
    if (!months) {
      if (d.E === 'Station' && d.H === 'Crime_Category') {
        // Monthly columns hold Excel date serials; quarter totals and rankings do not.
        months = Object.fromEntries(Object.entries(d).filter(([c, v]) => colIndex(c) > colIndex('I') && /^\d{5}$/.test(v)).map(([c, v]) => [c, month(+v)]))
      }
      continue
    }
    if (d.G !== 'Western Cape' || d.C !== 'Station' || !WANTED.has(d.H)) continue
    const st = byKey.get(norm(d.E))
    if (!st) continue
    if (!counts.has(st.station)) counts.set(st.station, new Map())
    const cat = counts.get(st.station)
    if (!cat.has(d.H)) cat.set(d.H, new Map())
    for (const [col, m] of Object.entries(months)) if (d[col] !== undefined) cat.get(d.H).set(m, +d[col])
    rows++
  }
  if (!months) throw new Error(`${file}: header row not found`)
  console.log(`${file}: ${rows} rows, months ${Object.values(months)[0]} … ${Object.values(months).at(-1)}`)
}

const files = process.argv.slice(2)
if (!files.length) throw new Error('Usage: bun scripts/build-saps.js data-raw/*.xlsx')
files.forEach(readFile)

const missing = stations.filter((s) => !counts.has(s.station)).map((s) => s.station)
if (missing.length) console.warn('No SAPS rows for:', missing.join(', '))

// ---------- outputs ----------
const addMonths = (m, n) => { const d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7) }
const range = (end, n) => Array.from({ length: n }, (_, i) => addMonths(end, i - n + 1))
const label = (m) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-ZA', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const allMonths = new Set([...counts.values()].flatMap((cats) => [...cats.values()].flatMap((m) => [...m.keys()])))
const sorted = [...allMonths].sort()

// The 12-month period is the latest one that also has the 12 months before it (for the change %).
const end = sorted.findLast((m) => range(m, 24).every((x) => allMonths.has(x)))
if (!end) throw new Error('Need 24 continuous months. Add more quarterly files.')
const cur = range(end, 12), prev = range(addMonths(end, -12), 12)
const sum = (cats, cat, months) => months.reduce((n, m) => n + (cats.get(cat)?.get(m) ?? 0), 0)
const tourist = (cats, months) => Object.values(TOURIST).reduce((n, c) => n + sum(cats, c, months), 0)
const pct = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : null)

// Newest quarter in the files (may be after the 12-month period, e.g. a later release).
const latestQ = range(sorted.at(-1), 3)
const hasLatest = latestQ.every((m) => allMonths.has(m)) && latestQ.every((m) => allMonths.has(addMonths(m, -12)))

const rows = stations.filter((s) => counts.has(s.station)).map((s) => {
  const cats = counts.get(s.station)
  const row = { station: s.station, code: null, lat: s.lat, lng: s.lng, population: null, tourist_area: TOURIST_PRECINCTS.has(s.station) }
  for (const [col, cat] of Object.entries(TOURIST)) row[col] = sum(cats, cat, cur)
  for (const [col, cat] of Object.entries(OTHER)) row[col] = sum(cats, cat, cur)
  row.tourist_relevant_total = tourist(cats, cur)
  row.prev_tourist_relevant_total = tourist(cats, prev)
  row.change_pct = pct(row.tourist_relevant_total, row.prev_tourist_relevant_total)
  if (hasLatest) row.latest_quarter = { total: tourist(cats, latestQ), prev: tourist(cats, latestQ.map((m) => addMonths(m, -12))) }
  return row
}).sort((a, b) => b.tourist_relevant_total - a.tourist_relevant_total)
rows.forEach((r, i) => { r.rank_in_cape_town = i + 1 })

const total = (k) => rows.reduce((n, r) => n + r[k], 0)
const city = {
  stations: rows.length,
  tourist_relevant_total: total('tourist_relevant_total'),
  prev_tourist_relevant_total: total('prev_tourist_relevant_total'),
  contact_crime: total('contact_crime'),
  serious_crime_17: total('serious_crime_17'),
}
city.change_pct = pct(city.tourist_relevant_total, city.prev_tourist_relevant_total)
const period = `${label(cur[0])} – ${label(end)}`
const summary = {
  source: 'SAPS quarterly crime statistics (saps.gov.za), station level. Stations: City of Cape Town GIS.',
  period, period_months: cur, compared_with: `${label(prev[0])} – ${label(prev.at(-1))}`,
  latest_quarter: hasLatest ? `${label(latestQ[0])} – ${label(latestQ.at(-1))}` : null,
  city_totals: city,
  precincts: rows,
}
await Bun.write(`${ROOT}public/data/cpt_summary.json`, JSON.stringify(summary, null, 1) + '\n')

// 24 continuous months of tourist-relevant crime per station, for the dashboard trend chart.
const trendMonths = range(end, 24)
for (const r of rows) {
  const cats = counts.get(r.station)
  const lines = trendMonths.map((m) => `${label(m)},${tourist(cats, [m])}`)
  const slug = r.station.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
  await Bun.write(`${ROOT}public/data/cpt_monthly_${slug}.csv`, 'month,tourist_relevant_total\n' + lines.join('\n') + '\n')
}

// SQL seed for the area_baseline table (defined in supabase/schema.sql).
const COLS = ['station', 'code', 'lat', 'lng', 'population', 'tourist_area', ...Object.keys(TOURIST), ...Object.keys(OTHER),
  'tourist_relevant_total', 'prev_tourist_relevant_total', 'change_pct', 'rank_in_cape_town']
const q = (v) => (v == null ? 'null' : typeof v === 'string' ? `'${v.replaceAll("'", "''")}'` : String(v))
const sql = `-- REAL SAPS data: ${rows.length} City of Cape Town police stations, ${period} vs ${summary.compared_with}.
-- Generated by scripts/build-saps.js from SAPS quarterly crime statistics. Police figures count ALL victims, not only tourists.
-- tourist_relevant_total = common robbery + robbery with aggravating circumstances + theft out of/from motor vehicle
--                          + carjacking + all theft not mentioned elsewhere.
truncate public.area_baseline;
insert into public.area_baseline (${COLS.join(', ')}) values
${rows.map((r) => '  (' + COLS.map((c) => q(r[c])).join(', ') + ')').join(',\n')};
`
await Bun.write(`${ROOT}supabase/seed_area_baseline.sql`, sql)

console.log(`Period ${period} (vs ${summary.compared_with}); latest quarter: ${summary.latest_quarter ?? 'n/a'}`)
console.log(`City: ${city.tourist_relevant_total} tourist-relevant incidents (${city.change_pct}%) across ${rows.length} stations`)
for (const s of TOURIST_PRECINCTS) {
  const r = rows.find((x) => x.station === s)
  console.log(`  ${s}: ${r?.tourist_relevant_total} (${r?.change_pct}%), rank ${r?.rank_in_cape_town}`)
}
