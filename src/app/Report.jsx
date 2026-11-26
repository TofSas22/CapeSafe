import { useState } from 'react'
import { Chip, Icon } from '../components/ui.jsx'
import { ZONES, zoneById } from '../data/zones.js'
import { METHODS, CRIME_TYPES, COUNTRIES } from '../data/methods.js'
import { t } from '../lib/i18n.js'
import { getArea, setArea } from '../lib/prefs.js'
import { createIncident } from '../lib/api.js'
import { toast } from '../lib/toast.js'
import { navigate } from '../router.js'

export default function Report() {
  const [form, setForm] = useState({ area: getArea(), crime_type: '', method: '' })
  const [sending, setSending] = useState(false)
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))
  const input = (k) => ({ value: form[k] || '', onChange: (e) => set(k)(e.target.value) })
  const zone = zoneById(form.area)
  // The area's known methods first, then the rest.
  const methods = [...zone.watch, ...METHODS.filter((m) => !zone.watch.includes(m))]

  async function submit(e) {
    e.preventDefault()
    if (!form.crime_type) return toast(t('report.need_type'), 'warn')
    setSending(true)
    try {
      const row = await createIncident(form)
      setArea(form.area)
      navigate(`/report/sent/${row.case_ref}`)
    } catch (err) {
      console.warn('createIncident failed', err)
      toast(t('report.error'), 'error')
      setSending(false)
    }
  }

  return (
    <main className="screen">
      <header className="page-head pad"><h1>{t('report.title')}</h1></header>
      <form className="pad stack" onSubmit={submit} noValidate>
        <label className="loc-chip">
          <Icon name="pin" size={18} />
          <span className="sr-only">{t('report.location')}</span>
          <select {...input('area')}>
            {ZONES.map((z) => <option key={z.id} value={z.id}>{t(`zone.${z.id}.name`)}</option>)}
          </select>
          <Icon name="chevronDown" size={16} />
        </label>

        <fieldset>
          <legend className="section-title">{t('report.what')}</legend>
          <div className="chip-row">
            {CRIME_TYPES.map((c) => (
              <Chip key={c} selected={form.crime_type === c} onClick={() => set('crime_type')(c)}>{t(`crime.${c}`)}</Chip>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="section-title">{t('report.how')}</legend>
          <div className="chip-row">
            {methods.map((m) => (
              <Chip key={m} selected={form.method === m} onClick={() => set('method')(form.method === m ? '' : m)}>{t(`method.${m}`)}</Chip>
            ))}
          </div>
        </fieldset>

        <details className="more">
          <summary>{t('report.more')}</summary>
          <div className="stack">
            <label className="field">{t('report.vehicle')}<input maxLength={100} placeholder={t('report.vehicle_ph')} {...input('vehicle')} /></label>
            <label className="field">{t('report.plate')}<input maxLength={20} autoCapitalize="characters" placeholder={t('report.plate_ph')} {...input('plate')} /></label>
            <label className="field">{t('report.details')}<textarea rows={3} maxLength={500} {...input('description')} /></label>
            <label className="field">{t('report.country')}
              <select {...input('visitor_country')}>
                <option value="">—</option>
                {COUNTRIES.map((c) => <option key={c} value={c}>{t(`country.${c}`)}</option>)}
              </select>
            </label>
            <label className="field">{t('report.flight')}<input type="date" {...input('flight_home')} /></label>
          </div>
        </details>

        <p className="muted small">{t('report.privacy')}</p>
        <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
          {sending ? t('report.sending') : t('report.send')}
        </button>
      </form>
    </main>
  )
}
