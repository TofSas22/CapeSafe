// Pure helpers that turn incidents into chart data ([{ label, value }]) and headline numbers.
const DAY = 86400000

export function countSince(incidents, days, until = Date.now()) {
  const from = until - days * DAY
  return incidents.filter((i) => { const ts = Date.parse(i.created_at); return ts >= from && ts < until }).length
}

// Change of the last `days` vs the `days` before, in whole percent (null if no baseline).
export function changePct(incidents, days = 7) {
  const now = Date.now()
  const cur = countSince(incidents, days, now)
  const prev = countSince(incidents, days, now - days * DAY)
  return prev ? Math.round(((cur - prev) / prev) * 100) : null
}

export function perDay(incidents, days = 30, locale = 'en') {
  const out = []
  const today = new Date(); today.setHours(0, 0, 0, 0)
  for (let d = days - 1; d >= 0; d--) {
    const start = today.getTime() - d * DAY
    out.push({
      label: new Date(start).toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
      value: incidents.filter((i) => { const ts = Date.parse(i.created_at); return ts >= start && ts < start + DAY }).length,
    })
  }
  return out
}

export function countBy(incidents, key) {
  const m = new Map()
  for (const i of incidents) m.set(i[key], (m.get(i[key]) || 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

export function median(nums) {
  if (!nums.length) return null
  const s = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

// Minutes from report to call-back, for incidents that were called back.
export function responseMinutes(incidents) {
  return incidents
    .filter((i) => i.called_back_at)
    .map((i) => (Date.parse(i.called_back_at) - Date.parse(i.created_at)) / 60000)
    .filter((m) => m >= 0)
}

export const fmtPct = (p) => (p > 0 ? `+${p}%` : `${p}%`)
export const fmtNum = (n) => (n == null || Number.isNaN(+n) ? '—' : Number(n).toLocaleString('en-ZA'))
