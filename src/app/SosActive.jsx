import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/ui.jsx'
import { zoneById } from '../data/zones.js'
import { t } from '../lib/i18n.js'
import { getArea, getShareTrip } from '../lib/prefs.js'
import { createIncident } from '../lib/api.js'
import { toast } from '../lib/toast.js'
import { navigate } from '../router.js'

// Logs an SOS incident (the dashboard sees it live). No real calls or SMS in the MVP.
export default function SosActive() {
  const sent = useRef(false)
  const [ref, setRef] = useState(null)
  const zone = zoneById(getArea())

  useEffect(() => {
    if (sent.current) return // guard against StrictMode's double effect run
    sent.current = true
    createIncident({ area: zone.id, is_sos: true })
      .then((row) => setRef(row.case_ref))
      .catch((err) => console.warn('SOS insert failed', err))
  }, [zone.id])

  const alerted = [
    { icon: 'shield', text: t('sos.desk') },
    { icon: 'shield', text: t('sos.saps', { station: zone.precincts[0] }) },
    ...(getShareTrip() ? [{ icon: 'users', text: t('sos.contact') }] : []),
  ]
  const safe = () => { toast(t('sos.safe_toast'), 'ok'); navigate('/') }

  return (
    <main className="sos-screen">
      <div className="sos-pulse" aria-hidden="true"><Icon name="phone" size={44} /></div>
      <h1>{t('sos.title')}</h1>
      <p>{t('sos.sub')}</p>
      <p className="sos-ref" role="status">{ref ? t('sos.ref', { ref }) : t('sos.sending')}</p>

      <section className="sos-list">
        <h2>{t('sos.alerted')}</h2>
        <ul>
          {alerted.map((a) => (
            <li key={a.text}><Icon name={a.icon} size={18} /> {a.text} <Icon name="check" size={18} className="sos-tick" /></li>
          ))}
        </ul>
      </section>

      <a href="tel:10111" className="btn btn-white btn-block"><Icon name="phone" /> {t('sos.call')}</a>
      <button type="button" className="btn btn-outline-white btn-block" onClick={safe}>{t('sos.safe')}</button>
    </main>
  )
}
