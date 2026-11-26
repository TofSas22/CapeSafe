// ALL data access lives here. Screens call these functions; nothing else talks to Supabase.
// Without .env, the same functions run against an in-memory array of sample data
// (synced between tabs of one browser with BroadcastChannel).
import { supabase, demoMode } from './supabase.js'
import { makeCaseRef } from './caseRef.js'
import { sampleIncidents, materialize, DEMO_DEVICE } from './sampleData.js'
import { ZONE_IDS, zoneById } from '../data/zones.js'
import { METHODS, CRIME_TYPES, SOS_TYPE, COUNTRIES } from '../data/methods.js'
import { getLang } from './i18n.js'
export { demoMode }

const DAY_MS = 86400000

// ---- device id: anonymous, never a name or email ----
// For the hackathon demo every browser starts as "Sarah" (DEMO_DEVICE), so "My cases" shows her
// sample cases alongside any report sent from this browser. A real build would use a random id:
// 'dev-' + crypto.randomUUID().
const DEVICE_KEY = 'capesafe.device.v2'
export function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (!id) { id = DEMO_DEVICE; localStorage.setItem(DEVICE_KEY, id) }
    return id
  } catch { return DEMO_DEVICE }
}

// ---- validation ----
const clean = (s, max = 500) => (typeof s === 'string' && s.trim() ? s.trim().slice(0, max) : null)
const normPlate = (s) => clean(s, 20)?.toUpperCase().replace(/[^A-Z0-9]/g, '') || null

function validate(input) {
  if (!ZONE_IDS.includes(input.area)) throw new Error('Unknown area')
  const method = input.is_sos ? 'other' : input.method || 'other'
  if (!METHODS.includes(method)) throw new Error('Unknown method')
  const crime = input.is_sos ? SOS_TYPE : input.crime_type
  if (!CRIME_TYPES.includes(crime) && crime !== SOS_TYPE) throw new Error('Unknown crime type')
  const zone = zoneById(input.area)
  const date = /^\d{4}-\d{2}-\d{2}$/.test(input.flight_home || '') ? input.flight_home : null
  return {
    case_ref: makeCaseRef(),
    device_id: deviceId(),
    area: input.area,
    lat: zone.lat, lng: zone.lng, // pin choice replaces GPS for the demo
    crime_type: crime,
    method,
    vehicle: clean(input.vehicle, 100),
    plate: normPlate(input.plate),
    description: clean(input.description),
    is_sos: !!input.is_sos,
    status: 'logged',
    visitor_country: COUNTRIES.includes(input.visitor_country) ? input.visitor_country : null,
    flight_home: date,
    lang: getLang(),
  }
}

// ---- demo store ----
const STORE_KEY = 'capesafe.demoReports'
const listeners = new Set()
let mem = null
const channel = demoMode && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('capesafe') : null

function demoRows() {
  if (!mem) {
    const now = Date.now()
    let saved = []
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || '[]') } catch { /* ignore */ }
    mem = [...saved, ...sampleIncidents().map((r) => materialize(r, now))]
  }
  return mem
}
function demoInsert(row, broadcast = true) {
  demoRows().unshift(row)
  if (broadcast) {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '[]')
      localStorage.setItem(STORE_KEY, JSON.stringify([row, ...saved].slice(0, 50)))
    } catch { /* ignore */ }
    channel?.postMessage({ type: 'insert', row })
  }
  listeners.forEach((fn) => fn(row))
}
if (channel) channel.onmessage = (e) => { if (e.data?.type === 'insert') demoInsert(e.data.row, false) }

// ---- incidents ----
export async function createIncident(input) {
  const row = validate(input)
  if (demoMode) {
    const full = { ...row, id: row.case_ref, created_at: new Date().toISOString(), called_back_at: null, saps_case_no: null }
    demoInsert(full)
    return full
  }
  const { data, error } = await supabase.from('incidents').insert(row).select().single()
  if (error) throw error
  return data
}

export async function listIncidents({ days = 30 } = {}) {
  const since = new Date(Date.now() - days * DAY_MS).toISOString()
  if (demoMode) return demoRows().filter((r) => r.created_at >= since)
  const { data, error } = await supabase.from('incidents').select('*')
    .gte('created_at', since).order('created_at', { ascending: false }).limit(2000)
  if (error) throw error
  return data
}

export async function myCases() {
  const id = deviceId()
  if (demoMode) return demoRows().filter((r) => r.device_id === id)
  const { data, error } = await supabase.from('incidents').select('*')
    .eq('device_id', id).order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getCase(ref) {
  if (demoMode) return demoRows().find((r) => r.case_ref === ref) || null
  const { data, error } = await supabase.from('incidents').select('*').eq('case_ref', ref).maybeSingle()
  if (error) throw error
  return data
}

// Calls `onInsert(row)` for every new incident. Returns an unsubscribe function.
export function subscribeIncidents(onInsert) {
  if (demoMode) { listeners.add(onInsert); return () => listeners.delete(onInsert) }
  const ch = supabase.channel('incidents-live')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'incidents' }, (p) => onInsert(p.new))
    .subscribe()
  return () => { supabase.removeChannel(ch) }
}

// ---- syndicate detection ----
// Rule: 3 or more reports with the same method + area in the last 7 days = a possible syndicate.
// "other" and SOS alerts have no shared method, so they never cluster.
export const CLUSTER_MIN = 3
export const CLUSTER_WINDOW_DAYS = 7

export function findClusters(incidents, now = Date.now()) {
  const since = now - CLUSTER_WINDOW_DAYS * DAY_MS
  const groups = new Map()
  for (const inc of incidents) {
    if (inc.method === 'other' || inc.is_sos) continue
    if (Date.parse(inc.created_at) < since) continue
    const key = `${inc.area}|${inc.method}`
    if (!groups.has(key)) groups.set(key, { id: key, area: inc.area, method: inc.method, reports: [] })
    groups.get(key).reports.push(inc)
  }
  return [...groups.values()]
    .filter((g) => g.reports.length >= CLUSTER_MIN)
    .map((g) => {
      g.reports.sort((a, b) => b.created_at.localeCompare(a.created_at))
      return { ...g, count: g.reports.length, latest: g.reports[0].created_at }
    })
    .sort((a, b) => b.latest.localeCompare(a.latest))
}

// The cluster a given report belongs to, or null.
export function clusterFor(incident, incidents) {
  return findClusters(incidents).find((c) => c.reports.some((r) => r.case_ref === incident.case_ref)) || null
}

export { areaBaseline, citySummary, precinctShapes, monthlyTrend } from './sapsData.js'
export { searchPlaces } from './places.js'
