// REAL police data (SAPS, Oct 2024 – Sep 2025). Re-exported through lib/api.js.
// Every loader returns null / [] when the data pack is not installed yet, so screens
// can show a "data pack missing" note instead of breaking.
import { supabase, demoMode } from './supabase.js'

const base = import.meta.env.BASE_URL + 'data/'

async function getJson(file) {
  try {
    const res = await fetch(base + file)
    if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) return null
    return await res.json()
  } catch { return null }
}

// Normalises the precinct list in cpt_summary.json (array, or object keyed by station).
function precinctsFromSummary(summary) {
  const p = summary?.precincts ?? summary?.stations
  if (Array.isArray(p)) return p
  if (p && typeof p === 'object') return Object.entries(p).map(([station, v]) => ({ station, ...v }))
  return []
}

// area_baseline rows. In demo mode, read from cpt_summary.json instead of the database.
export async function areaBaseline() {
  if (!demoMode) {
    const { data, error } = await supabase.from('area_baseline').select('*')
    if (!error && data?.length) return data
  }
  return precinctsFromSummary(await getJson('cpt_summary.json'))
}

export async function citySummary() {
  return getJson('cpt_summary.json')
}

export async function precinctShapes() {
  const geo = await getJson('cpt_police_precincts.geojson')
  return geo?.features?.length ? geo : null
}

// 24-month SAPS trend for one station, from public/data/cpt_monthly_<slug>.csv.
// Uses the first column as the label and the tourist-relevant (or last numeric) column as value.
// Adjust the file name here if the data pack names its CSVs differently.
export async function monthlyTrend(station) {
  const slug = station.toLowerCase().replace(/[^a-z0-9]+/g, '_')
  try {
    const res = await fetch(`${base}cpt_monthly_${slug}.csv`)
    if (!res.ok || (res.headers.get('content-type') || '').includes('html')) return null
    const [head, ...lines] = (await res.text()).trim().split(/\r?\n/)
    const cols = head.split(',').map((c) => c.trim().toLowerCase())
    const first = (lines[0] || '').split(',')
    let vi = cols.indexOf('tourist_relevant_total')
    if (vi < 0) for (let i = cols.length - 1; i > 0 && vi < 0; i--) if (first[i] && !Number.isNaN(+first[i])) vi = i
    if (vi < 1) return null
    return lines.map((l) => l.split(',')).map((c) => ({ label: c[0], value: +c[vi] })).filter((d) => !Number.isNaN(d.value))
  } catch { return null }
}
