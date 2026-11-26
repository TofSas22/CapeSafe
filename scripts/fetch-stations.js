// Downloads the SAPS police station points inside the City of Cape Town from the City's GIS
// and writes public/data/cpt_stations.json. These define which SAPS stations count as "Cape Town".
// Usage: bun scripts/fetch-stations.js
// Source: City of Cape Town, Theme_Based/Safety_Security MapServer, layer 7 "Police Stations".
const SOURCE = 'https://citymaps.capetown.gov.za/agsext/rest/services/Theme_Based/Safety_Security/MapServer/7/query'
  + '?where=1%3D1&outFields=STN,CLST&outSR=4326&f=geojson'

const res = await fetch(SOURCE)
if (!res.ok) throw new Error(`City GIS returned ${res.status}`)
const geo = await res.json()

const stations = geo.features
  .map((f) => ({
    station: String(f.properties.STN).trim(),
    cluster: String(f.properties.CLST || '').trim(),
    lng: +f.geometry.coordinates[0].toFixed(5),
    lat: +f.geometry.coordinates[1].toFixed(5),
  }))
  .sort((a, b) => a.station.localeCompare(b.station))

await Bun.write(new URL('../public/data/cpt_stations.json', import.meta.url), JSON.stringify(stations, null, 1) + '\n')
console.log(`Wrote ${stations.length} stations to public/data/cpt_stations.json`)
