import { t } from '../lib/i18n.js'

const LEVELS = ['low', 'mid', 'high']

// 3-segment meter; segments light up to the current level.
export default function RiskMeter({ level, onDark }) {
  const n = LEVELS.indexOf(level) + 1
  return (
    <div className={`risk${onDark ? ' risk-dark' : ''}`}>
      <div className="risk-bar" role="meter" aria-valuemin={1} aria-valuemax={3} aria-valuenow={n}
        aria-label={t('risk.label')} aria-valuetext={t(`risk.${level}`)}>
        {LEVELS.map((l, i) => <span key={l} className={`risk-seg${i < n ? ` on-${level}` : ''}`} />)}
      </div>
      <span className="risk-text">{t(`risk.${level}`)}</span>
    </div>
  )
}
