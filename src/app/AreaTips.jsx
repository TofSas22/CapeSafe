import SosButton from '../components/SosButton.jsx'
import { Icon, RiskMeter } from '../components/ui.jsx'
import { Empty } from '../components/Status.jsx'
import { zoneById } from '../data/zones.js'
import { t } from '../lib/i18n.js'
import { setArea } from '../lib/prefs.js'

const TONES = ['pink', 'yellow', 'mint']

export default function AreaTips({ id }) {
  const zone = zoneById(id)
  if (!zone) return <main className="screen pad"><Empty>{t('tips.unknown')}</Empty></main>

  return (
    <main className="screen">
      <header className="tips-head">
        <a href="#/map" className="icon-btn" aria-label={t('common.back')}><Icon name="back" /></a>
        <h1>{t(`zone.${zone.id}.name`)}</h1>
        <RiskMeter level={zone.risk} onDark />
        <p>{t(`zone.${zone.id}.today`)}</p>
      </header>

      <div className="pad stack">
        <section>
          <h2 className="section-title">{t('tips.watch')}</h2>
          <ul className="watch-list">
            {zone.watch.map((m) => (
              <li key={m}>
                <Icon name="alert" className="watch-icon" />
                <div><strong>{t(`method.${m}`)}</strong><p>{t(`sign.${m}`)}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="section-title">{t('tips.do')}</h2>
          <div className="tiles">
            {zone.rules.map((r, i) => <p key={r} className={`tile tone-${TONES[i]}`}>{t(r)}</p>)}
          </div>
        </section>

        <a href="#/report" className="btn btn-ghost btn-block" onClick={() => setArea(zone.id)}>
          <Icon name="report" /> {t('tips.report')}
        </a>
        <SosButton />
      </div>
    </main>
  )
}
