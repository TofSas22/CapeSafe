import Icon from '../components/Icon.jsx'
import { Empty } from '../components/Status.jsx'
import { t } from '../lib/i18n.js'

const ago = (iso) => {
  const h = Math.round((Date.now() - Date.parse(iso)) / 3600000)
  return h < 1 ? t('dash.just_now') : h < 48 ? t('dash.hours_ago', { n: h }) : t('dash.days_ago', { n: Math.round(h / 24) })
}

// Possible syndicates. Compact = Overview card; otherwise a selectable list for Signals.
export default function ClusterList({ clusters, compact, selected, onSelect, reviewed = new Set() }) {
  if (!clusters.length) return <Empty>{t('dash.no_clusters')}</Empty>
  return (
    <ul className="cluster-list">
      {clusters.map((c) => {
        const body = (
          <>
            <span className="cluster-count" aria-hidden="true">{c.count}</span>
            <span className="cluster-text">
              <strong>{t(`method.${c.method}`)} · {t(`zone.${c.area}.name`)}</strong>
              <small>{t('dash.cluster_line', { n: c.count, when: ago(c.latest) })}</small>
            </span>
            {reviewed.has(c.id) ? <span className="pill-ok">{t('dash.reviewed')}</span> : <Icon name="chevron" size={18} />}
          </>
        )
        return (
          <li key={c.id}>
            {compact || !onSelect
              ? <a className="cluster-item" href={`#/dashboard/signals`}>{body}</a>
              : <button type="button" className={`cluster-item${selected === c.id ? ' on' : ''}`}
                aria-pressed={selected === c.id} onClick={() => onSelect(c.id)}>{body}</button>}
          </li>
        )
      })}
    </ul>
  )
}
