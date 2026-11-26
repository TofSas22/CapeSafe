// Place search: OpenStreetMap Nominatim, limited to the City of Cape Town.
// Nominatim's usage policy allows at most 1 request per second, so calls are spaced out and
// cached, and the UI only searches after a pause or on Enter (never on every keystroke).
// Only the typed query is sent; no device id or other user data.
import { getLang, t } from './i18n.js'
import { ZONES } from '../data/zones.js'

const NOMINATIM = 'https://nominatim.openstreetmap.org/search'
export const CPT_BOUNDS = [[-34.36, 18.3], [-33.47, 19.0]] // [south, west], [north, east]
const VIEWBOX = '18.30,-33.47,19.00,-34.36'
const cache = new Map()
let lastCall = 0

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export async function searchPlaces(query, stations = []) {
  const q = query.trim().slice(0, 100)
  if (q.length < 2) return []
  const key = getLang() + ':' + q.toLowerCase()
  if (cache.has(key)) return cache.get(key)
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return localSearch(q, stations)

  const gap = 1100 - (Date.now() - lastCall)
  if (gap > 0) await wait(gap)
  lastCall = Date.now()
  try {
    const url = `${NOMINATIM}?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=za&viewbox=${VIEWBOX}`
      + `&bounded=1&limit=6&accept-language=${getLang()}`
    const res = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error(`Nominatim ${res.status}`)
    const results = (await res.json()).map((r) => {
      const [south, north, west, east] = r.boundingbox.map(Number)
      const parts = r.display_name.split(',').map((s) => s.trim())
      return {
        id: 'osm-' + r.place_id,
        name: r.name || parts[0],
        detail: parts.slice(1, 3).join(', '),
        lat: +r.lat, lng: +r.lon,
        bbox: [[south, west], [north, east]],
      }
    })
    cache.set(key, results)
    return results
  } catch (err) {
    console.warn('Place search failed, using offline list', err)
    return localSearch(q, stations)
  }
}

// Offline fallback: the app's 5 areas plus the SAPS police stations.
export function localSearch(query, stations = []) {
  const q = query.toLowerCase()
  const zones = ZONES.map((z) => ({ id: 'zone-' + z.id, zoneId: z.id, name: t(`zone.${z.id}.name`), detail: 'CapeSafe', lat: z.lat, lng: z.lng }))
  const police = stations.map((s) => ({ id: 'saps-' + s.station, name: s.station, detail: t('map.police_station'), lat: +s.lat, lng: +s.lng }))
  return [...zones, ...police]
    .filter((p) => p.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.toLowerCase().indexOf(q) - b.name.toLowerCase().indexOf(q))
    .slice(0, 8)
    .map((p) => ({ ...p, offline: true }))
}
