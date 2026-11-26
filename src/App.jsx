import { lazy, Suspense, useEffect } from 'react'
import { useHashRoute, match, navigate } from './router.js'
import { useLang } from './lib/i18n.js'
import { seenWelcome } from './lib/prefs.js'
import TabBar from './components/TabBar.jsx'
import Toaster from './components/Toaster.jsx'
import { Loading } from './components/Status.jsx'
import Welcome from './app/Welcome.jsx'
import Home from './app/Home.jsx'
import SafetyMap from './app/SafetyMap.jsx'
import AreaTips from './app/AreaTips.jsx'
import Report from './app/Report.jsx'
import ReportSent from './app/ReportSent.jsx'
import MyCases from './app/MyCases.jsx'
import SosActive from './app/SosActive.jsx'

// Recharts only loads with the dashboard, which keeps the phone app light.
const Dashboard = lazy(() => import('./dashboard/DashLayout.jsx'))

function appScreen(path) {
  let p
  if (path === '/welcome') return { el: <Welcome />, bare: true }
  if (path === '/sos') return { el: <SosActive />, bare: true }
  if (path === '/map') return { el: <SafetyMap /> }
  if ((p = match('/area/:id', path))) return { el: <AreaTips id={p.id} /> }
  if (path === '/report') return { el: <Report /> }
  if ((p = match('/report/sent/:ref', path))) return { el: <ReportSent caseRef={p.ref} /> }
  if (path === '/cases') return { el: <MyCases /> }
  return { el: <Home /> }
}

export default function App() {
  const path = useHashRoute()
  const lang = useLang() // re-render everything when the language changes

  useEffect(() => {
    if (path === '/' && !seenWelcome()) navigate('/welcome')
  }, [path])

  if (path.startsWith('/dashboard')) {
    return (
      <>
        <Suspense fallback={<Loading />}><Dashboard path={path} /></Suspense>
        <Toaster />
      </>
    )
  }

  const { el, bare } = appScreen(path)
  return (
    <div className={`phone${bare ? ' phone-bare' : ''}`} key={lang}>
      {el}
      {!bare && <TabBar path={path} />}
      <Toaster />
    </div>
  )
}
