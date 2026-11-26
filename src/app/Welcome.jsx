import { useState } from 'react'
import MountainBand from '../components/MountainBand.jsx'
import { ARRIVAL_RULES } from '../data/zones.js'
import { t } from '../lib/i18n.js'
import { getShareTrip, setShareTrip, markWelcomeSeen } from '../lib/prefs.js'
import { navigate } from '../router.js'

const TONES = ['pink', 'yellow', 'mint']

export default function Welcome() {
  const [share, setShare] = useState(getShareTrip)
  const toggle = () => { setShare(!share); setShareTrip(!share) }
  const go = () => { markWelcomeSeen(); navigate('/') }

  return (
    <main className="screen">
      <MountainBand>
        <h1 className="band-title">{t('welcome.title')}</h1>
        <p className="band-sub">{t('welcome.sub')}</p>
      </MountainBand>
      <div className="pad stack">
        <ol className="rule-list">
          {ARRIVAL_RULES.map((key, i) => (
            <li key={key} className={`rule-card tone-${TONES[i]}`}>
              <span className="rule-num" aria-hidden="true">{i + 1}</span>
              <div>
                <h2 className="rule-title">{t(`${key}.title`)}</h2>
                <p>{t(key)}</p>
              </div>
            </li>
          ))}
        </ol>
        <label className="switch-row">
          <span>
            <strong>{t('welcome.share')}</strong>
            <small>{t('welcome.share_hint')}</small>
          </span>
          <input type="checkbox" className="switch" checked={share} onChange={toggle} />
        </label>
        <button type="button" className="btn btn-primary btn-block" onClick={go}>{t('welcome.go')}</button>
      </div>
    </main>
  )
}
