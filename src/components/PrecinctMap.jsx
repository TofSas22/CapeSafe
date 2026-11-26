import { projection, LAND, pathFrom } from '../lib/geo.js'

// 5 steps, teal (fewer incidents) to red (more). Police figures, not CapeSafe reports.
export const STEPS = ['#CFE6E8', '#8EC3C8', '#E9C46A', '#EE8D5B', '#E63946']
const NAME_KEYS = ['station', 'STATION', 'name', 'NAME', 'COMPNT_NM', 'precinct', 'PRECINCT']

const nameOf = (f) => String(NAME_KEYS.map((k) => f.properties?.[k]).find(Boolean) || '').toLowerCase()

function ringsOf(geom) {
  if (geom?.type === 'Polygon') return geom.coordinates
  if (geom?.type === 'MultiPolygon') return geom.coordinates.flat()
  return []
}

// Heatmap: REAL precinct boundaries (if the data pack is installed), filled by SAPS
// tourist-relevant totals, with CapeSafe report dots and radial blobs on top.
export default function PrecinctMap({ geojson, baseline = [], incidents = [], hotspots = [], width = 640, label }) {
  const { height, xy } = projection(width)
  const totals = new Map(baseline.map((b) => [String(b.station).toLowerCase(), +b.tourist_relevant_total]))
  const sorted = [...totals.values()].filter((v) => v > 0).sort((a, b) => a - b)
  const step = (v) => {
    if (!(v > 0) || !sorted.length) return '#EFE7DA'
    const rank = sorted.findIndex((s) => s >= v) / sorted.length
    return STEPS[Math.min(4, Math.floor(rank * 5))]
  }
  const maxCount = Math.max(1, ...hotspots.map((h) => h.count))

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="map-svg" role="img" aria-label={label}>
      <defs>
        <radialGradient id="blob-teal"><stop offset="0" stopColor="#0E5E6F" stopOpacity=".55" /><stop offset="1" stopColor="#0E5E6F" stopOpacity="0" /></radialGradient>
        <radialGradient id="blob-red"><stop offset="0" stopColor="#E63946" stopOpacity=".7" /><stop offset="1" stopColor="#E63946" stopOpacity="0" /></radialGradient>
        <clipPath id="view"><rect width={width} height={height} /></clipPath>
      </defs>
      <rect width={width} height={height} fill="#CFE8EC" />
      <g clipPath="url(#view)">
        {geojson
          ? geojson.features.map((f, i) => (
            <path key={i} d={ringsOf(f.geometry).map((r) => pathFrom(r, xy)).join('')}
              fill={step(totals.get(nameOf(f)))} stroke="#fff" strokeWidth=".8" fillRule="evenodd" />
          ))
          : <path d={pathFrom(LAND, xy)} fill="#F3EBDD" stroke="#D8CBB5" />}
        {/* No open precinct boundaries: show each SAPS station as a coloured disc instead. */}
        {!geojson && baseline.filter((b) => b.lat != null).map((b) => {
          const [x, y] = xy(+b.lng, +b.lat)
          return <circle key={b.station} cx={x} cy={y} r="9" fill={step(+b.tourist_relevant_total)} stroke="#fff" strokeWidth="2"><title>{`${b.station}: ${b.tourist_relevant_total}`}</title></circle>
        })}
        {hotspots.map((h) => {
          const [x, y] = xy(h.lng, h.lat)
          const r = 18 + 50 * Math.sqrt(h.count / maxCount)
          return <circle key={h.id} cx={x} cy={y} r={r} fill={`url(#blob-${h.cluster ? 'red' : 'teal'})`} />
        })}
        {incidents.map((inc) => {
          const [x, y] = xy(inc.lng, inc.lat)
          return <circle key={inc.case_ref} cx={x} cy={y} r={inc.fresh ? 6 : 2.6}
            fill={inc.is_sos ? '#E63946' : '#0A4654'} stroke={inc.fresh ? '#fff' : 'none'} strokeWidth="2"
            className={inc.fresh ? 'dot-fresh' : undefined} />
        })}
      </g>
    </svg>
  )
}
