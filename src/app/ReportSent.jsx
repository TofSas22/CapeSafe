import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../components/ui.jsx'
import { Loading, ErrorState } from '../components/Status.jsx'
import { t } from '../lib/i18n.js'
import { getCase, listIncidents, clusterFor } from '../lib/api.js'

export default function ReportSent({ caseRef }) {
  const [state, setState] = useState({ loading: true })

  const load = useCallback(async () => {
    setState({ loading: true })
    try {
      const [incident, recent] = await Promise.all([getCase(caseRef), listIncidents({ days: 7 })])
      const cluster = incident ? clusterFor(incident, recent) : null
      setState({ linked: cluster ? cluster.count - 1 : 0 })
    } catch (err) {
      console.warn('ReportSent load failed', err)
      setState({ error: true })
    }
  }, [caseRef])
  useEffect(() => { load() }, [load])

  return (
    <main className="screen pad stack sent">
      <div className="sent-check" aria-hidden="true"><Icon name="check" size={40} strokeWidth={3} /></div>
      <h1 className="center">{t('sent.title')}</h1>

      <section className="card case-card">
        <span className="muted">{t('sent.case')}</span>
        <strong className="case-ref">{caseRef}</strong>
      </section>

      {state.loading && <Loading />}
      {state.error && <ErrorState onRetry={load} />}
      {state.linked > 0 && (
        <div className="linked-banner" role="status">
          <Icon name="link" />
          <div><strong>{t('sent.linked', { n: state.linked })}</strong><p>{t('sent.linked_sub')}</p></div>
        </div>
      )}

      <section>
        <h2 className="section-title">{t('sent.next')}</h2>
        <ol className="steps">
          {['sent.step1', 'sent.step2', 'sent.step3'].map((k, i) => (
            <li key={k}><span className="step-num" aria-hidden="true">{i + 1}</span><p>{t(k)}</p></li>
          ))}
        </ol>
      </section>

      <a href="#/cases" className="btn btn-primary btn-block">{t('sent.track')}</a>
    </main>
  )
}
