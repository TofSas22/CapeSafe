import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { t } from '../lib/i18n.js'
import { CPT_BOUNDS } from '../lib/places.js'
import { STEPS } from './PrecinctMap.jsx'

// Live street map (Leaflet + OpenStreetMap tiles), limited to the City of Cape Town.
// Shows the 5 app areas, N2 Exit 18, SAPS stations coloured by tourist-relevant crime, and a searched place.
// OpenStreetMap's standard tiles: free, no API key, attribution required. Fine for a demo; for real
// traffic switch to a keyed provider (see README). CARTO's basemaps now need an API key.
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const RISK = { high: '#E63946', mid: '#F4A100', low: '#2A9D8F' }

// Tooltips get a DOM node with textContent, so outside text (place names) never becomes HTML.
const text = (s, cls) => { const el = document.createElement('span'); el.textContent = s; if (cls) el.className = cls; return el }

function stepColor(value, sorted) {
  if (!(value > 0) || !sorted.length) return '#9CA3AF'
  const rank = sorted.findIndex((s) => s >= value) / sorted.length
  return STEPS[Math.min(4, Math.floor(rank * 5))]
}

export default function LiveMap({ zones, selected, onSelect, place, stations = [], exit18, onOffline }) {
  const el = useRef(null)
  const map = useRef(null)
  const layers = useRef({})
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  // Create the map once; remove it on unmount (StrictMode-safe).
  useEffect(() => {
    const m = L.map(el.current, { maxBounds: CPT_BOUNDS, maxBoundsViscosity: 0.8, minZoom: 10, maxZoom: 18, zoomControl: true })
      .setView([-33.935, 18.46], 12)
    let loaded = 0, failed = 0
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 18 })
      .on('tileload', () => { loaded++ })
      .on('tileerror', () => { if (++failed > 3 && loaded === 0) onOffline?.() })
      .addTo(m)
    layers.current = { stations: L.layerGroup().addTo(m), zones: L.layerGroup().addTo(m), place: L.layerGroup().addTo(m) }
    map.current = m
    return () => { m.remove(); map.current = null }
  }, [onOffline])

  // SAPS stations, coloured by tourist-relevant crime (5 steps, fewer to more).
  useEffect(() => {
    const g = layers.current.stations
    if (!g) return
    g.clearLayers()
    const sorted = stations.map((s) => +s.tourist_relevant_total).filter((v) => v > 0).sort((a, b) => a - b)
    for (const s of stations) {
      if (s.lat == null) continue
      L.circleMarker([+s.lat, +s.lng], { radius: 6, color: '#fff', weight: 1.5, fillColor: stepColor(+s.tourist_relevant_total, sorted), fillOpacity: 0.95 })
        .bindTooltip(text(`${s.station} SAPS · ${Number(s.tourist_relevant_total).toLocaleString('en-ZA')}`))
        .addTo(g)
    }
  }, [stations])

  // App areas (tap to select) + the Exit 18 warning.
  useEffect(() => {
    const g = layers.current.zones
    if (!g) return
    g.clearLayers()
    for (const z of zones) {
      const on = z.id === selected
      L.circleMarker([z.lat, z.lng], { radius: on ? 14 : 11, color: on ? '#0E5E6F' : '#fff', weight: on ? 4 : 3, fillColor: RISK[z.risk], fillOpacity: 1 })
        .bindTooltip(text(t(`zone.${z.id}.name`)), { permanent: true, direction: 'top', offset: [0, -10], className: 'map-tip' })
        .on('click', () => onSelectRef.current?.(z.id))
        .addTo(g)
    }
    if (exit18) {
      L.circleMarker([exit18.lat, exit18.lng], { radius: 7, color: '#fff', weight: 2, fillColor: '#1D2327', fillOpacity: 1 })
        .bindTooltip(text(t('exit18')), { permanent: true, direction: 'bottom', offset: [0, 8], className: 'map-tip map-tip-sm' })
        .addTo(g)
    }
  }, [zones, selected, exit18])

  // Searched place: marker + fly there.
  useEffect(() => {
    const g = layers.current.place, m = map.current
    if (!g || !m) return
    g.clearLayers()
    if (!place) return
    L.circleMarker([place.lat, place.lng], { radius: 10, color: '#fff', weight: 3, fillColor: '#0A4654', fillOpacity: 1 })
      .bindTooltip(text(place.name), { permanent: true, direction: 'top', offset: [0, -10], className: 'map-tip map-tip-place' })
      .addTo(g)
    if (place.bbox) m.flyToBounds(place.bbox, { maxZoom: 16, padding: [24, 24], duration: 0.8 })
    else m.flyTo([place.lat, place.lng], 15, { duration: 0.8 })
  }, [place])

  // Pan to a selected area.
  useEffect(() => {
    const z = zones.find((x) => x.id === selected)
    if (z && map.current && !place) map.current.panTo([z.lat, z.lng])
  }, [selected, zones, place])

  return <div ref={el} className="live-map" role="region" aria-label={t('map.label')} />
}
