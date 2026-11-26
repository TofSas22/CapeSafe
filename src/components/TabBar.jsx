import Icon from './Icon.jsx'
import { t } from '../lib/i18n.js'

const TABS = [
  { path: '/', icon: 'home', key: 'tab.home' },
  { path: '/map', icon: 'map', key: 'tab.map' },
  { path: '/report', icon: 'report', key: 'tab.report' },
  { path: '/cases', icon: 'cases', key: 'tab.cases' },
]

export default function TabBar({ path }) {
  const active = (p) => (p === '/' ? path === '/' : path.startsWith(p))
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((tab) => (
        <a key={tab.path} href={`#${tab.path}`} className={`tab${active(tab.path) ? ' tab-on' : ''}`}
          aria-current={active(tab.path) ? 'page' : undefined}>
          <Icon name={tab.icon} />
          <span>{t(tab.key)}</span>
        </a>
      ))}
    </nav>
  )
}
