import { useMemo } from 'react'
import Card from '../components/Card.jsx'
import PrecinctMap, { STEPS } from '../components/PrecinctMap.jsx'
import { TrendChart, HBarChart } from '../components/charts.jsx'
import { ZONES } from '../data/zones.js'
import { t } from '../lib/i18n.js'
import { countSince, changePct, perDay, countBy, median, responseMinutes, fmtPct } from './stats.js'
import SapsPanel from './SapsPanel.jsx'
import ClusterList from './ClusterList.jsx'

export default function Overview({ incidents, clusters, fresh, baseline, summary, geo }) {
  const s = useMemo(() => {
    const week = incidents.filter((i) => Date.now() - Date.parse(i.created_at) < 7 * 86400000)
    return {
      total: incidents.length,
      change: changePct(incidents, 7),
      sosWeek: week.filter((i) => i.is_sos).length,
      medianCb: median(responseMinutes(incidents.filter((i) => i.is_sos))),
      daily: perDay(incidents, 30),
      byType: countBy(incidents, 'crime_type').map(([k, v]) => ({ label: t(`crime.${k}`), value: v, color: k === 'SOS' ? '#E63946' : undefined })),
      hotspots: ZONES.map((z) => ({
        id: z.id, lat: z.lat, lng: z.lng,
        count: incidents.filter((i) => i.area === z.id).length,
        cluster: clusters.some((c) => c.area === z.id),
      })),
      dots: week.map((i) => ({ ...i, fresh: fresh.has(i.case_ref) })),
    }
  }, [incidents, clusters, fresh])

  const title = clusters.length
    ? t('dash.ov.title_cluster', { n: clusters.length, area: t(`zone.${clusters[0].area}.name`) })
    : s.change == null ? t('dash.ov.title_flat')
      : t(s.change <= 0 ? 'dash.ov.title_down' : 'dash.ov.title_up', { pct: Math.abs(s.change) })

  const sample = t('common.sample')
  return (
    <div className="dash-page">
      <header className="dash-head">
        <h1>{title}</h1>
        <p className="muted">{t('dash.ov.sub')}</p>
      </header>

      <div className="kpis">
        <Kpi label={t('dash.kpi.reports')} value={s.total} sub={s.change == null ? '' : t('dash.kpi.vs_week', { pct: fmtPct(s.change) })} pulse={fresh.size} />
        <Kpi label={t('dash.kpi.syndicates')} value={clusters.length} tone={clusters.length ? 'red' : ''} sub={t('dash.kpi.syndicates_sub')} />
        <Kpi label={t('dash.kpi.sos')} value={s.sosWeek} sub={t('dash.kpi.sos_sub')} />
        <Kpi label={t('dash.kpi.callback')} value={s.medianCb == null ? '—' : `${Math.round(s.medianCb)} min`} sub={t('dash.kpi.callback_sub')} />
      </div>
      <p className="note">{t('dash.kpi.note', { sample })}</p>

      <div className="grid-2">
        <Card title={t('dash.ov.heatmap')} note={geo ? t('dash.saps_label', { period: summary?.period || '' }) : t('dash.pack_missing')} className="span-row">
          <PrecinctMap geojson={geo} baseline={baseline} incidents={s.dots} hotspots={s.hotspots} label={t('dash.ov.heatmap_label')} />
          <div className="legend">
            {baseline.length > 0 && <span>{t('dash.ov.legend_saps')}</span>}
            {baseline.length > 0 && STEPS.map((c) => <i key={c} style={{ background: c }} />)}
            <span className="legend-blob" /> {t('dash.ov.legend_reports')}
            <span className="legend-blob red" /> {t('dash.ov.legend_cluster')} <span className="note">({sample})</span>
          </div>
        </Card>
        <Card title={t('dash.ov.syndicates')} note={sample}>
          <ClusterList clusters={clusters} compact />
        </Card>
      </div>

      <div className="grid-2">
        <Card title={t('dash.ov.per_day')} note={sample}>
          <TrendChart data={s.daily} label={t('dash.ov.per_day')} />
        </Card>
        <Card title={t('dash.ov.by_type')} note={sample}>
          <HBarChart data={s.byType} label={t('dash.ov.by_type')} />
        </Card>
      </div>

      <SapsPanel baseline={baseline} summary={summary} />
    </div>
  )
}

function Kpi({ label, value, sub, tone, pulse }) {
  return (
    <section className={`card kpi${tone ? ` kpi-${tone}` : ''}`}>
      <span className="kpi-label">{label}</span>
      <strong key={pulse} className={`kpi-value${pulse ? ' kpi-pulse' : ''}`}>{value}</strong>
      {sub && <span className="kpi-sub">{sub}</span>}
    </section>
  )
}
