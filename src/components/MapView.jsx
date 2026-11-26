import { projection, LAND, MOUNTAINS, N2, pathFrom } from '../lib/geo.js'
import { t } from '../lib/i18n.js'

const RISK_COLOR = { high: 'var(--risk-high)', mid: 'var(--risk-mid)', low: 'var(--risk-low)' }

// Hand-drawn SVG of the Cape Peninsula. Tapping a pin selects an area (replaces GPS for the demo).
export default function MapView({ zones, selected, onSelect, exit18, width = 400 }) {
  const { height, xy } = projection(width)
  const keySelect = (id) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(id) }
  }
  const [ex, ey] = exit18 ? xy(exit18.lng, exit18.lat) : []

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="map-svg" role="group" aria-label={t('map.label')}>
      <rect width={width} height={height} fill="#CFE8EC" />
      <path d={pathFrom(LAND, xy)} fill="#F3EBDD" stroke="#D8CBB5" strokeWidth="1.5" />
      {MOUNTAINS.map((m, i) => <path key={i} d={pathFrom(m, xy)} fill="#C9D8C2" />)}
      <path d={pathFrom(N2, xy, false)} fill="none" stroke="#B9A88E" strokeWidth="3" strokeDasharray="6 4" />

      {exit18 && (
        <g aria-label={t('exit18')} role="img">
          <rect x={ex - 6} y={ey - 6} width="12" height="12" rx="2" fill="var(--ink)" transform={`rotate(45 ${ex} ${ey})`} />
          <text x={ex} y={ey + 20} textAnchor="middle" className="map-label map-label-sm">{t('exit18')}</text>
        </g>
      )}

      {zones.map((z) => {
        const [x, y] = xy(z.lng, z.lat)
        const on = selected === z.id
        return (
          <g
            key={z.id} role="button" tabIndex={0} className="map-pin"
            aria-label={`${t(`zone.${z.id}.name`)}, ${t(`risk.${z.risk}`)}`} aria-pressed={on}
            onClick={() => onSelect?.(z.id)} onKeyDown={keySelect(z.id)}
          >
            <circle cx={x} cy={y} r="22" fill="transparent" />
            {on && <circle cx={x} cy={y} r="17" fill="none" stroke="var(--teal)" strokeWidth="3" />}
            <circle cx={x} cy={y} r="11" fill={RISK_COLOR[z.risk]} stroke="#fff" strokeWidth="3" />
            <text x={x} y={y - 20} textAnchor="middle" className={`map-label${on ? ' map-label-on' : ''}`}>
              {t(`zone.${z.id}.name`)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
