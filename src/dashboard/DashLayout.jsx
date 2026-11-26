import Icon from '../components/Icon.jsx'
import { Loading, ErrorState } from '../components/Status.jsx'
import { t } from '../lib/i18n.js'
import { demoMode } from '../lib/api.js'
import useDashData from './useDashData.js'
import Overview from './Overview.jsx'
import Signals from './Signals.jsx'
import Cases from './Cases.jsx'

const NAV = [
  { path: '/dashboard', icon: 'grid', key: 'dash.nav.overview' },
  { path: '/dashboard/signals', icon: 'radar', key: 'dash.nav.signals' },
  { path: '/dashboard/cases', icon: 'clock', key: 'dash.nav.cases' },
]

export default function DashLayout({ path }) {
  const data = useDashData()
  const page = path.startsWith('/dashboard/signals') ? Signals : path.startsWith('/dashboard/cases') ? Cases : Overview

  return (
    <div className="dash">
      <aside className="dash-side">
        <div className="dash-brand"><Icon name="shield" /> {t('app.name')}</div>
        <p className="dash-org">{t('dash.org')}</p>
        <nav aria-label={t('dash.nav.label')}>
          {NAV.map((n) => {
            const on = n.path === path || (n.path !== '/dashboard' && path.startsWith(n.path))
            return (
              <a key={n.path} href={`#${n.path}`} className={`dash-nav${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined}>
                <Icon name={n.icon} size={20} /> {t(n.key)}
                {n.icon === 'radar' && data.clusters.length > 0 && <span className="badge">{data.clusters.length}</span>}
              </a>
            )
          })}
        </nav>
        <div className="dash-live"><span className="live-dot" aria-hidden="true" /> {t(demoMode ? 'dash.live_demo' : 'dash.live')}</div>
        <a href="#/" className="dash-nav dash-app-link"><Icon name="phone" size={20} /> {t('dash.open_app')}</a>
      </aside>
      <main className="dash-main">
        {data.status === 'loading' && <Loading />}
        {data.status === 'error' && <ErrorState onRetry={data.reload} />}
        {data.status === 'ready' && <PageView page={page} data={data} />}
      </main>
    </div>
  )
}

function PageView({ page: Page, data }) {
  return <Page {...data} />
}
