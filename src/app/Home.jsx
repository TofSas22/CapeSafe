import { useState } from 'react'
import MountainBand from '../components/MountainBand.jsx'
import SosButton from '../components/SosButton.jsx'
import { Card, Icon, RiskMeter } from '../components/ui.jsx'
import { ZONES, zoneById } from '../data/zones.js'
import { t } from '../lib/i18n.js'
import { getArea, setArea, DEMO_NAME } from '../lib/prefs.js'
import { demoMode } from '../lib/api.js'

const TONES = ['pink', 'yellow', 'mint']

export default function Home() {
  const [area, setAreaState] = useState(getArea)
  const zone = zoneById(area)
  const change = (e) => { setAreaState(e.target.value); setArea(e.target.value) }

  return (
    <main className="screen">
      <MountainBand overlap>
        <h1 className="band-title">{t('home.greeting', { name: DEMO_NAME })}</h1>
        <label className="area-select">
          <span className="band-sub">{t('home.area')}</span>
          <span className="select-wrap">
            <select value={area} onChange={change}>
              {ZONES.map((z) => <option key={z.id} value={z.id}>{t(`zone.${z.id}.name`)}</option>)}
            </select>
            <Icon name="chevronDown" size={18} />
          </span>
        </label>
      </MountainBand>

      <div className="pad stack">
        <Card title={t('home.today')}>
          <RiskMeter level={zone.risk} />
          <p className="muted">{t(`zone.${zone.id}.today`)}</p>
        </Card>

        <section>
          <h2 className="section-title">{t('home.rules')}</h2>
          <div className="tiles">
            {zone.rules.map((r, i) => <p key={r} className={`tile tone-${TONES[i]}`}>{t(r)}</p>)}
          </div>
        </section>

        <a href="#/map" className="row-link">
          <Icon name="map" />
          <span><strong>{t('home.open_map')}</strong><small>{t('home.open_map_sub')}</small></span>
          <Icon name="chevron" />
        </a>

        <SosButton />
        {demoMode && <p className="demo-note">{t('common.demo_mode')}</p>}
      </div>
    </main>
  )
}
