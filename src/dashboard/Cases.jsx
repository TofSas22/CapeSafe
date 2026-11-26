import { useMemo } from 'react'
import Card from '../components/Card.jsx'
import { HBarChart, ColumnChart } from '../components/charts.jsx'
import { Empty } from '../components/Status.jsx'
import { OPEN_STATUSES } from '../data/methods.js'
import { t } from '../lib/i18n.js'
import { median, responseMinutes } from './stats.js'

// How far along each status is. `resolved` can close a case at any point, so it counts as investigated.
const STAGE = { logged: 0, called_back: 0, saps_case: 1, investigating: 2, resolved: 2, arrest: 3 }
const BUCKETS = [[0, 5, '0–5'], [5, 10, '5–10'], [10, 15, '10–15'], [15, Infinity, '15+']]

export default function Cases({ incidents }) {
  const s = useMemo(() => {
    const reports = incidents.filter((i) => !i.is_sos)
    const funnel = ['reported', 'case_no', 'investigating', 'arrest'].map((k, i) => ({
      label: t(`dash.cases.${k}`), value: reports.filter((r) => STAGE[r.status] >= i).length,
    }))
    const sosMin = responseMinutes(incidents.filter((i) => i.is_sos))
    const buckets = BUCKETS.map(([lo, hi, label]) => ({
      label: `${label} min`, value: sosMin.filter((m) => m >= lo && m < hi).length, color: lo >= 15 ? '#E63946' : undefined,
    }))
    const open = reports.filter((r) => OPEN_STATUSES.includes(r.status))
      .sort((a, b) => (a.flight_home || '9999').localeCompare(b.flight_home || '9999'))
    return { funnel, buckets, med: median(sosMin), open }
  }, [incidents])

  const today = new Date().toISOString().slice(0, 10)
  const soon = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  const sample = t('common.sample')

  return (
    <div className="dash-page">
      <header className="dash-head">
        <h1>{s.med == null ? t('dash.cases.title_none') : t('dash.cases.title', { m: Math.round(s.med) })}</h1>
        <p className="muted">{t('dash.cases.sub')}</p>
      </header>
      <div className="grid-2">
        <Card title={t('dash.cases.funnel')} note={sample}>
          <HBarChart data={s.funnel} label={t('dash.cases.funnel')} />
        </Card>
        <Card title={t('dash.cases.sos')} note={sample}>
          <p className="big-number">{s.med == null ? '—' : `${Math.round(s.med)} min`} <small>{t('dash.cases.median')}</small></p>
          <ColumnChart data={s.buckets} label={t('dash.cases.sos')} height={170} />
        </Card>
      </div>
      <Card title={t('dash.cases.open', { n: s.open.length })} note={sample}>
        {!s.open.length ? <Empty>{t('dash.cases.none_open')}</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr>{['flight', 'case', 'area', 'type', 'country', 'status'].map((h) => <th key={h} scope="col">{t(`dash.col.${h}`)}</th>)}</tr></thead>
              <tbody>
                {s.open.slice(0, 25).map((r) => (
                  <tr key={r.case_ref} className={r.flight_home && r.flight_home <= soon && r.flight_home >= today ? 'row-warn' : ''}>
                    <td>{r.flight_home || '—'}</td><td className="mono">{r.case_ref}</td><td>{t(`zone.${r.area}.name`)}</td>
                    <td>{t(`crime.${r.crime_type}`)}</td><td>{r.visitor_country || '—'}</td><td>{t(`status.${r.status}`)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="note">{t('dash.cases.flight_note')}</p>
      </Card>
    </div>
  )
}
