import { useEffect, useState } from 'react'
import Card from '../components/Card.jsx'
import { TrendChart } from '../components/charts.jsx'
import { Empty, Loading } from '../components/Status.jsx'
import { ZONES, zoneById } from '../data/zones.js'
import { t } from '../lib/i18n.js'
import { monthlyTrend } from '../lib/api.js'
import { fmtNum, fmtPct } from './stats.js'

// Figures quoted in the build spec, used only if cpt_summary.json is not installed yet.
const CITY_FALLBACK = { tourist_relevant_total: 75189, change_pct: -10.5 }

export default function SapsPanel({ baseline, summary }) {
  const [zoneId, setZoneId] = useState('lionshead')
  const [trend, setTrend] = useState({ loading: true })
  const byStation = new Map(baseline.map((b) => [String(b.station).toLowerCase(), b]))
  const city = summary?.city_totals || CITY_FALLBACK
  const station = zoneById(zoneId).precincts[0]

  useEffect(() => {
    let live = true
    setTrend({ loading: true })
    monthlyTrend(station).then((data) => live && setTrend({ data }))
    return () => { live = false }
  }, [station])

  return (
    <>
      <section className="glance" aria-label={t('dash.saps.glance')}>
        <h2>{t('dash.saps.glance')}</h2>
        <div><strong>{fmtNum(city.tourist_relevant_total)}</strong><span>{t('dash.saps.city_total')}</span></div>
        <div><strong>{fmtPct(city.change_pct)}</strong><span>{t('dash.saps.city_change')}</span></div>
        <span className="note note-light">{t('dash.saps_label')}</span>
      </section>
      <p className="note">{t('dash.saps.caveat')}</p>

      <h2 className="section-title">{t('dash.saps.title')}</h2>
      {!baseline.length && <Empty>{t('dash.pack_missing_long')}</Empty>}
      <div className="saps-grid">
        {ZONES.map((z) => (
          <Card key={z.id} title={t(`zone.${z.id}.name`)} note={t('dash.saps_short')}>
            {z.precincts.map((p) => {
              const row = byStation.get(p.toLowerCase())
              return (
                <div key={p} className="saps-row">
                  <span className="saps-station">{p}</span>
                  <strong>{fmtNum(row?.tourist_relevant_total)}</strong>
                  <span className={+row?.change_pct > 0 ? 'up' : 'down'}>{row ? fmtPct(+row.change_pct) : ''}</span>
                  {row?.rank_in_cape_town && <span className="muted small">{t('dash.saps.rank', { n: row.rank_in_cape_town })}</span>}
                </div>
              )
            })}
          </Card>
        ))}
      </div>

      <Card title={t('dash.saps.trend', { station })} note={t('dash.saps_label')}>
        <label className="field field-inline">{t('dash.saps.zone')}
          <select value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
            {ZONES.map((z) => <option key={z.id} value={z.id}>{t(`zone.${z.id}.name`)}</option>)}
          </select>
        </label>
        {trend.loading && <Loading />}
        {!trend.loading && !trend.data && <Empty>{t('dash.pack_missing_trend')}</Empty>}
        {trend.data && <TrendChart data={trend.data} label={t('dash.saps.trend', { station })} color="#0A4654" />}
      </Card>
    </>
  )
}
