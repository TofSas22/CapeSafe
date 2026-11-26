import { useCallback, useEffect, useState } from 'react'
import { Card, Icon } from '../components/ui.jsx'
import { Loading, ErrorState, Empty } from '../components/Status.jsx'
import { OPEN_STATUSES } from '../data/methods.js'
import { t, getLang } from '../lib/i18n.js'
import { myCases } from '../lib/api.js'

const STEPS = ['logged', 'called_back', 'saps_case', 'investigating']

function Timeline({ status }) {
  const end = status === 'arrest' || status === 'resolved'
  const steps = [...STEPS, end ? status : 'resolved']
  const reached = end ? steps.length : STEPS.indexOf(status) + 1
  return (
    <ol className="timeline">
      {steps.map((s, i) => (
        <li key={s} className={i < reached ? 'done' : ''} aria-current={i === reached - 1 ? 'step' : undefined}>
          <span className="tl-dot" aria-hidden="true">{i < reached && <Icon name="check" size={12} strokeWidth={3} />}</span>
          {t(`status.${s}`)}
        </li>
      ))}
    </ol>
  )
}

export default function MyCases() {
  const [state, setState] = useState({ loading: true })
  const load = useCallback(async () => {
    setState({ loading: true })
    try { setState({ cases: await myCases() }) } catch (err) {
      console.warn('myCases failed', err)
      setState({ error: true })
    }
  }, [])
  useEffect(() => { load() }, [load])

  const cases = state.cases || []
  const open = cases.some((c) => OPEN_STATUSES.includes(c.status) && !c.is_sos)
  const date = (iso) => new Date(iso).toLocaleDateString(getLang(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  return (
    <main className="screen">
      <header className="page-head pad"><h1>{t('cases.title')}</h1></header>
      <div className="pad stack">
        {open && (
          <div className="fly-prompt">
            <Icon name="plane" />
            <div><strong>{t('cases.fly_title')}</strong><p>{t('cases.fly_body')}</p></div>
          </div>
        )}
        {state.loading && <Loading />}
        {state.error && <ErrorState onRetry={load} />}
        {state.cases && !cases.length && <Empty>{t('cases.empty')}</Empty>}
        {cases.map((c) => (
          <Card key={c.case_ref} title={c.case_ref} note={date(c.created_at)}>
            <p className="muted">
              {t(`crime.${c.crime_type}`)} · {t(`zone.${c.area}.name`)}
              {c.method !== 'other' && ` · ${t(`method.${c.method}`)}`}
            </p>
            <Timeline status={c.status} />
          </Card>
        ))}
      </div>
    </main>
  )
}
