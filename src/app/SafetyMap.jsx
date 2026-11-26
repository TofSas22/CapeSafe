import { useState } from 'react'
import MapView from '../components/MapView.jsx'
import { Card, Chip, RiskMeter } from '../components/ui.jsx'
import { ZONES, EXIT_18, zoneById } from '../data/zones.js'
import { t } from '../lib/i18n.js'
import { getArea, setArea } from '../lib/prefs.js'

export default function SafetyMap() {
  const [selected, setSelected] = useState(getArea)
  const zone = zoneById(selected)
  const select = (id) => { setSelected(id); setArea(id) }

  return (
    <main className="screen">
      <header className="page-head pad">
        <h1>{t('map.title')}</h1>
        <p className="muted">{t('map.hint')}</p>
      </header>
      <div className="map-frame">
        <MapView zones={ZONES} selected={selected} onSelect={select} exit18={EXIT_18} />
      </div>
      <div className="pad stack">
        <div className="chip-row" aria-hidden="true">
          {['high', 'mid', 'low'].map((r) => (
            <Chip key={r} icon={<span className={`dot dot-${r}`} />}>{t(`risk.${r}`)}</Chip>
          ))}
        </div>
        <Card title={t(`zone.${zone.id}.name`)} className="selected-card">
          <RiskMeter level={zone.risk} />
          <p className="muted">{t(`zone.${zone.id}.today`)}</p>
          <a className="btn btn-primary btn-block" href={`#/area/${zone.id}`}>{t('map.see_tips')}</a>
        </Card>
      </div>
    </main>
  )
}
