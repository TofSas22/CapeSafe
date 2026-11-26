// SAMPLE incidents for the demo. Deterministic (fixed seed) so every browser tab and
// supabase/seed_incidents.sql (scripts/gen-seed.js) get the same rows.
// Times are "minutes ago" so the data always lands in the last 30 days.
//
// Planted patterns:
//  - Lion's Head trail muggings: 5 in total, only 2 in the last 7 days. Sarah's demo
//    report makes it 3, so the syndicate signal appears live ("Linked to 2 similar reports").
//  - Airport follow-home: 4 in the last 6 days, same white VW Polo. Already a signal.
//  - Sarah's own earlier cases (device 'demo-sarah', see deviceId() in api.js), one per stage,
//    so the "My cases" screen is populated. Chosen so they never add to a cluster.

export const DEMO_DEVICE = 'demo-sarah'

const DAY = 1440
const ZONE_POINTS = {
  airport: [-33.9715, 18.6021], cbd: [-33.9249, 18.4241], lionshead: [-33.9356, 18.389],
  tafelberg: [-33.9628, 18.4098], waterfront: [-33.9036, 18.4207],
}
// Noise methods per area. Lion's Head trail_mugging is left out on purpose (planted only).
const NOISE = {
  airport: ['airport_follow', 'smash_grab', 'fake_police', 'car_breakin'],
  cbd: ['pickpocket', 'atm_distraction', 'smash_grab', 'fake_police'],
  lionshead: ['car_breakin', 'pickpocket'],
  tafelberg: ['trail_mugging', 'car_breakin'],
  waterfront: ['pickpocket', 'atm_distraction', 'car_breakin'],
}
const TYPE_OF = {
  trail_mugging: 'Robbery', airport_follow: 'Robbery', atm_distraction: 'Scam', fake_police: 'Scam',
  smash_grab: 'Theft', car_breakin: 'Theft', pickpocket: 'Theft', other: 'Assault',
}
const COUNTRIES = ['GB', 'GB', 'DE', 'DE', 'FR', 'US', 'NL', 'US', 'GB', 'DE']
const LANG_OF = { DE: 'de', FR: 'fr' }
const CARS = ['White VW Polo', 'Silver Toyota Corolla', 'Grey Hyundai i20', 'Blue Nissan Almera']

function rng(seed) { // mulberry32
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

export function sampleIncidents() {
  const r = rng(2026)
  const pick = (a) => a[Math.floor(r() * a.length)]
  const rows = []
  // area|method -> noise count in the last 7 days, capped at 2 so noise never forms a cluster.
  const recent = { 'airport|airport_follow': 2 } // planted cluster below is already big enough

  const add = (area, method, ago, extra = {}) => {
    const [lat, lng] = ZONE_POINTS[area]
    const country = pick(COUNTRIES)
    const isSos = extra.is_sos || false
    const status = statusFor(ago, r)
    const called = status === 'logged' ? null : ago - (isSos ? 3 + Math.floor(r() * 18) : 20 + Math.floor(r() * 300))
    rows.push({
      case_ref: 'CS-S' + String(rows.length + 1).padStart(4, '0'),
      device_id: 'sample-' + (rows.length % 37),
      ago, area, method,
      crime_type: isSos ? 'SOS' : TYPE_OF[method],
      lat: +(lat + (r() - 0.5) * 0.012).toFixed(5),
      lng: +(lng + (r() - 0.5) * 0.012).toFixed(5),
      vehicle: null, plate: null, description: null,
      is_sos: isSos, status,
      visitor_country: country, lang: LANG_OF[country] || 'en',
      flight_home_days: Math.round(-ago / DAY) + 3 + Math.floor(r() * 12),
      called_back_ago: called != null && called > 0 ? called : null,
      saps_case_no: ['saps_case', 'investigating', 'arrest', 'resolved'].includes(status)
        ? `CAS ${100 + Math.floor(r() * 800)}/11/2026` : null,
      ...extra,
    })
  }

  // Planted Lion's Head cluster (2 recent, 3 older than 7 days).
  const trail = 'Two men waited near the chains on the upper trail and took my phone.'
  for (const d of [2.2, 4.6, 9.5, 11.8, 15.1]) add('lionshead', 'trail_mugging', Math.round(d * DAY), { description: trail })
  // Planted airport follow-home cluster.
  for (const d of [0.8, 2.6, 3.9, 5.7]) {
    add('airport', 'airport_follow', Math.round(d * DAY), {
      vehicle: 'White VW Polo', plate: d < 3 ? 'CA456' + (700 + Math.floor(r() * 99)) : null,
      description: 'Car followed us from the airport and blocked our gate.',
    })
  }

  while (rows.length < 150) {
    const area = pick(Object.keys(NOISE))
    const sos = r() < 0.07
    const method = sos ? 'other' : r() < 0.06 ? 'other' : pick(NOISE[area])
    const ago = Math.floor(r() * 30 * DAY)
    const k = area + '|' + method
    if (ago < 7 * DAY && method !== 'other') {
      if ((recent[k] || 0) >= 2) continue
      recent[k] = (recent[k] || 0) + 1
    }
    const extra = { is_sos: sos }
    if (!sos && method === 'other' && area === 'airport' && r() < 0.5) extra.crime_type = 'Hijacking'
    if (['smash_grab', 'fake_police'].includes(method) && r() < 0.5) extra.vehicle = pick(CARS)
    add(area, method, ago, extra)
  }

  // Sarah's cases: recent ones use 'other' (never clusters), older ones are outside the 7-day window.
  const sarah = (area, method, days, status, extra = {}) => add(area, method, Math.round(days * DAY), {
    device_id: DEMO_DEVICE, visitor_country: 'GB', lang: 'en', flight_home_days: 4, status,
    called_back_ago: Math.round(days * DAY) - 25,
    saps_case_no: status === 'called_back' ? null : `CAS ${310 + rows.length}/11/2026`,
    ...extra,
  })
  sarah('waterfront', 'other', 1.1, 'called_back', { crime_type: 'Assault', description: 'A man grabbed my arm outside the Clock Tower and tried to take my bag.' })
  sarah('airport', 'smash_grab', 8.3, 'saps_case', { description: 'Window smashed at the N2 Borcherds Quarry lights, handbag taken from the back seat.' })
  sarah('cbd', 'fake_police', 10.6, 'investigating', { vehicle: 'Silver Toyota Corolla', description: 'Two men in plain clothes said they were police and asked to check my wallet.' })
  sarah('tafelberg', 'car_breakin', 18.4, 'arrest', { description: 'Rental car broken into at the Platteklip Gorge parking. Camera stolen.' })
  return rows
}

function statusFor(ago, r) {
  const days = ago / DAY
  if (days < 0.1) return 'logged'
  if (days < 1) return r() < 0.7 ? 'called_back' : 'logged'
  if (days < 4) return r() < 0.6 ? 'saps_case' : 'called_back'
  if (days < 14) return pick4(r, ['saps_case', 'investigating', 'investigating', 'resolved'])
  return pick4(r, ['investigating', 'arrest', 'resolved', 'resolved'])
}
const pick4 = (r, a) => a[Math.floor(r() * a.length)]

// Turns relative sample rows into rows shaped like the database.
export function materialize(row, now = Date.now()) {
  const { ago, called_back_ago, flight_home_days, ...rest } = row
  const at = (m) => new Date(now - m * 60000).toISOString()
  const day = new Date(now + flight_home_days * DAY * 60000).toISOString().slice(0, 10)
  return { id: row.case_ref, ...rest, created_at: at(ago), called_back_at: called_back_ago ? at(called_back_ago) : null, flight_home: day }
}
