// Shared lat/lng -> SVG projection for MapView and PrecinctMap.
// x = (lng - minLng) * k * cos(34°), y = (maxLat - lat) * k   (34° ≈ Cape Town's latitude)
const COS34 = Math.cos((34 * Math.PI) / 180)

// The view used by both maps: Atlantic seaboard to the airport.
export const VIEW = { minLng: 18.33, maxLng: 18.65, minLat: -34.02, maxLat: -33.87 }

export function projection(width, b = VIEW) {
  const k = width / ((b.maxLng - b.minLng) * COS34)
  return {
    width,
    height: Math.round((b.maxLat - b.minLat) * k),
    xy: (lng, lat) => [(lng - b.minLng) * k * COS34, (b.maxLat - lat) * k],
  }
}

// Hand-traced land outline [lng, lat]: Table Bay shore, Atlantic seaboard, then the view's edge.
export const LAND = [
  [18.505, -33.87], [18.495, -33.885], [18.48, -33.9], [18.462, -33.905], [18.445, -33.903],
  [18.43, -33.9], [18.418, -33.899], [18.404, -33.897], [18.392, -33.902], [18.383, -33.91],
  [18.377, -33.919], [18.374, -33.928], [18.376, -33.939], [18.374, -33.95], [18.369, -33.962],
  [18.358, -33.98], [18.347, -33.995], [18.345, -34.01], [18.35, -34.02],
  [18.65, -34.02], [18.65, -33.87],
]
// Table Mountain massif, Lion's Head and Signal Hill (decorative relief).
export const MOUNTAINS = [
  [[18.392, -33.953], [18.405, -33.948], [18.43, -33.952], [18.445, -33.962], [18.44, -33.975], [18.42, -33.99], [18.395, -33.985], [18.383, -33.968]],
  [[18.384, -33.93], [18.39, -33.932], [18.395, -33.939], [18.388, -33.943], [18.381, -33.938]],
]
// N2 from the city to the airport.
export const N2 = [[18.432, -33.927], [18.47, -33.934], [18.52, -33.945], [18.56, -33.953], [18.58, -33.959], [18.6, -33.968]]

// Straight-line distance in km between two { lat, lng } points (haversine).
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

// The item in `list` closest to `point`, with its distance: { item, km } (or null).
export function nearest(point, list) {
  let best = null
  for (const item of list) {
    if (item.lat == null || item.lng == null) continue
    const km = distanceKm(point, { lat: +item.lat, lng: +item.lng })
    if (!best || km < best.km) best = { item, km }
  }
  return best
}

export function pathFrom(points, xy, close = true) {
  return points.map(([lng, lat], i) => {
    const [x, y] = xy(lng, lat)
    return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join('') + (close ? 'Z' : '')
}
