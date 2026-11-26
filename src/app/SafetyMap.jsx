import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import MapView from '../components/MapView.jsx'
import PlaceSearch from '../components/PlaceSearch.jsx'
import { Card, Chip, RiskMeter } from '../components/ui.jsx'
import { Loading } from '../components/Status.jsx'
import { ZONES, EXIT_18, zoneById } from '../data/zones.js'
import { t } from '../lib/i18n.js'
import { getArea, setArea } from '../lib/prefs.js'
import { areaBaseline, citySummary, searchPlaces } from '../lib/api.js'
import { nearest } from '../lib/geo.js'

// Leaflet loads only when the map opens, so Home stays light.
const LiveMap = lazy(() => import('../components/LiveMap.jsx'))
const NEAR_ZONE_KM = 2

export default function SafetyMap() {
  const [selected, setSelected] = useState(getArea)
  const [place, setPlace] = useState(null)
  const [saps, setSaps] = useState({ loading: true, rows: [], period: '' })
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false)

  useEffect(() => {
    let live = true
    Promise.all([areaBaseline(), citySummary()])
      .then(([rows, summary]) => live && setSaps({ rows, period: summary?.period || '' }))
      .catch(() => live && setSaps({ rows: [], period: '' }))
    return () => { live = false }
  }, [])

  const goOffline = useCallback(() => setOffline(true), [])
  const selectZone = (id) => { setSelected(id); setArea(id); setPlace(null) }
  const pickPlace = (p) => {
    if (p.zoneId) return selectZone(p.zoneId)
    setPlace(p)
    const near = nearest(p, ZONES)
    if (near && near.km <= NEAR_ZONE_KM) { setSelected(near.item.id); setArea(near.item.id) }
  }

  const zone = zoneById(selected)
  const nearZone = place ? nearest(place, ZONES) : null
  const zoneForCard = !place ? zone : nearZone && nearZone.km <= NEAR_ZONE_KM ? nearZone.item : null
  const station = place ? nearest(place, saps.rows) : { item: saps.rows.find((r) => r.station === zone.precincts[0]) }

  return (
    <main className="screen">
      <header className="page-head pad">
        <h1>{t('map.title')}</h1>
        <p className="muted">{t('map.hint')}</p>
      </header>
      <div className="pad search-pad">
        <PlaceSearch onSearch={(q) => searchPlaces(q, saps.rows)} onPick={pickPlace} />
      </div>
      <div className="map-frame">
        {offline
          ? <MapView zones={ZONES} selected={selected} onSelect={selectZone} exit18={EXIT_18} />
          : <Suspense fallback={<div className="live-map"><Loading /></div>}>
            <LiveMap zones={ZONES} selected={selected} onSelect={selectZone} place={place}
              stations={saps.rows} exit18={EXIT_18} onOffline={goOffline} />
          </Suspense>}
      </div>
      <div className="pad stack">
        <div className="chip-row" role="group" aria-label={t('map.areas')}>
          {ZONES.map((z) => (
            <Chip key={z.id} selected={!place && z.id === selected} onClick={() => selectZone(z.id)}
              icon={<span className={`dot dot-${z.risk}`} />}>{t(`zone.${z.id}.name`)}</Chip>
          ))}
        </div>
        {!offline && <p className="muted small">{t('map.legend_saps')}</p>}

        <Card title={place ? place.name : t(`zone.${zone.id}.name`)} className="selected-card">
          {place?.detail && <p className="muted small">{place.detail}</p>}
          {zoneForCard && <RiskMeter level={zoneForCard.risk} />}
          {zoneForCard && <p className="muted">{t(`zone.${zoneForCard.id}.today`)}</p>}
          {saps.loading ? <Loading /> : <SapsLine station={station?.item} km={place ? station?.km : null} period={saps.period} />}
          {zoneForCard && <a className="btn btn-primary btn-block" href={`#/area/${zoneForCard.id}`}>{t('map.see_tips')}</a>}
        </Card>
      </div>
    </main>
  )
}

function SapsLine({ station, km, period }) {
  if (!station) return null
  const change = +station.change_pct
  return (
    <div className="saps-line">
      <span className="note">{t('map.saps_label', { period })}</span>
      <p>
        <strong>{t('map.nearest_station', { station: station.station })}</strong>
        {km != null && <span className="muted"> · {km.toFixed(1)} km</span>}
      </p>
      <p>
        {t('map.saps_figure', { n: Number(station.tourist_relevant_total).toLocaleString('en-ZA') })}{' '}
        {!Number.isNaN(change) && <span className={change > 0 ? 'up' : 'down'}>{change > 0 ? '+' : ''}{change}%</span>}
      </p>
      <p className="muted small">{t('map.saps_caveat')}</p>
    </div>
  )
}
