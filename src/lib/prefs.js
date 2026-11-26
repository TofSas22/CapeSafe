// Small per-device preferences. Storage can be blocked (private mode), so every access is guarded.
import { ZONE_IDS } from '../data/zones.js'

function read(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
function write(key, value) {
  try { localStorage.setItem(key, value) } catch { /* ignore */ }
}

export const getArea = () => { const a = read('capesafe.area', 'waterfront'); return ZONE_IDS.includes(a) ? a : 'waterfront' }
export const setArea = (id) => write('capesafe.area', id)
export const getShareTrip = () => read('capesafe.share', '0') === '1'
export const setShareTrip = (on) => write('capesafe.share', on ? '1' : '0')
export const seenWelcome = () => read('capesafe.welcome', '0') === '1'
export const markWelcomeSeen = () => write('capesafe.welcome', '1')

// Demo persona: no accounts in the MVP, so the greeting name is fixed.
export const DEMO_NAME = 'Sarah'
