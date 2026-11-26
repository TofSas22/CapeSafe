import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  listIncidents, subscribeIncidents, findClusters, areaBaseline, citySummary, precinctShapes,
} from '../lib/api.js'
import { toast } from '../lib/toast.js'
import { t } from '../lib/i18n.js'

// Loads everything the dashboard needs once, then keeps incidents live via Realtime.
// Held by DashLayout so the subscription survives switching between dashboard pages.
export default function useDashData() {
  const [incidents, setIncidents] = useState([])
  const [extra, setExtra] = useState({ baseline: [], summary: null, geo: null })
  const [fresh, setFresh] = useState(() => new Set())
  const [status, setStatus] = useState('loading')

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const [rows, baseline, summary, geo] = await Promise.all([
        listIncidents({ days: 30 }), areaBaseline(), citySummary(), precinctShapes(),
      ])
      setIncidents(rows)
      setExtra({ baseline, summary, geo })
      setStatus('ready')
    } catch (err) {
      console.warn('dashboard load failed', err)
      setStatus('error')
    }
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => subscribeIncidents((row) => {
    setIncidents((list) => (list.some((i) => i.case_ref === row.case_ref) ? list : [row, ...list]))
    setFresh((s) => new Set(s).add(row.case_ref))
    const what = row.is_sos ? t('crime.SOS') : t(`method.${row.method}`)
    toast(t('dash.live_toast', { area: t(`zone.${row.area}.name`), what }), row.is_sos ? 'error' : 'info')
  }), [])

  const clusters = useMemo(() => findClusters(incidents), [incidents])
  return { status, reload: load, incidents, clusters, fresh, ...extra }
}
