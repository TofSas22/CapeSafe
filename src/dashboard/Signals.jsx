import { useState } from 'react'
import Card from '../components/Card.jsx'
import Chip from '../components/Chip.jsx'
import Icon from '../components/Icon.jsx'
import { Empty } from '../components/Status.jsx'
import { t } from '../lib/i18n.js'
import { toast } from '../lib/toast.js'
import { CLUSTER_MIN, CLUSTER_WINDOW_DAYS } from '../lib/api.js'
import ClusterList from './ClusterList.jsx'

// What the linked reports have in common, beyond area + method.
function sharedPatterns(reports) {
  const out = []
  const most = (vals) => {
    const m = new Map(); vals.filter(Boolean).forEach((v) => m.set(v, (m.get(v) || 0) + 1))
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]
  }
  const car = most(reports.map((r) => r.vehicle?.toLowerCase()))
  if (car && car[1] >= 2) out.push(t('dash.sig.same_vehicle', { v: car[0], n: car[1] }))
  const plate = most(reports.map((r) => r.plate?.slice(0, 5)))
  if (plate && plate[1] >= 2) out.push(t('dash.sig.plate', { p: plate[0] }))
  const part = most(reports.map((r) => ['night', 'morning', 'afternoon', 'evening'][Math.floor(new Date(r.created_at).getHours() / 6)]))
  if (part && part[1] >= 2) out.push(t(`dash.sig.time_${part[0]}`))
  return out
}

export default function Signals({ clusters }) {
  const [selectedId, setSelectedId] = useState(null)
  const [reviewed, setReviewed] = useState(() => new Set())
  const c = clusters.find((x) => x.id === selectedId) || clusters[0]
  const when = (iso) => new Date(iso).toLocaleString('en-ZA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  const title = c
    ? t('dash.sig.title', { n: c.count, method: t(`method.${c.method}`).toLowerCase(), area: t(`zone.${c.area}.name`), d: CLUSTER_WINDOW_DAYS })
    : t('dash.sig.title_none')
  const area = c && t(`zone.${c.area}.name`)

  return (
    <div className="dash-page">
      <header className="dash-head">
        <h1>{title}</h1>
        <p className="muted">{t('dash.sig.rule', { min: CLUSTER_MIN, d: CLUSTER_WINDOW_DAYS })} <span className="note">{t('common.sample')}</span></p>
      </header>
      {!c && <Empty>{t('dash.no_clusters')}</Empty>}
      {c && (
        <div className="signals">
          <Card title={t('dash.sig.list')}>
            <ClusterList clusters={clusters} selected={c.id} onSelect={setSelectedId} reviewed={reviewed} />
          </Card>
          <Card title={`${t(`method.${c.method}`)} · ${area}`} note={t('common.sample')}>
            <div className="chip-row">
              <Chip tone="teal">{area}</Chip>
              <Chip tone="teal">{t(`method.${c.method}`)}</Chip>
              <Chip tone="teal">{t('dash.sig.n_reports', { n: c.count, d: CLUSTER_WINDOW_DAYS })}</Chip>
              {sharedPatterns(c.reports).map((p) => <Chip key={p} tone="yellow">{p}</Chip>)}
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr>{['case', 'when', 'type', 'vehicle', 'plate', 'country', 'status'].map((h) => <th key={h} scope="col">{t(`dash.col.${h}`)}</th>)}</tr></thead>
                <tbody>
                  {c.reports.map((r) => (
                    <tr key={r.case_ref}>
                      <td className="mono">{r.case_ref}</td><td>{when(r.created_at)}</td><td>{t(`crime.${r.crime_type}`)}</td>
                      <td>{r.vehicle || '—'}</td><td className="mono">{r.plate || '—'}</td><td>{r.visitor_country || '—'}</td>
                      <td>{t(`status.${r.status}`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn-primary" onClick={() => toast(t('dash.sig.sent_saps', { n: c.count }), 'ok')}><Icon name="send" size={18} /> {t('dash.sig.send_saps')}</button>
              <button type="button" className="btn btn-ghost" onClick={() => toast(t('dash.sig.warned', { area }), 'ok')}><Icon name="alert" size={18} /> {t('dash.sig.warn', { area })}</button>
              <button type="button" className="btn btn-ghost" onClick={() => { setReviewed((s) => new Set(s).add(c.id)); toast(t('dash.sig.marked'), 'ok') }}><Icon name="check" size={18} /> {t('dash.sig.review')}</button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
