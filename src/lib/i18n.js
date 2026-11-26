import { useSyncExternalStore } from 'react'
import en from '../data/lang/en.js'
import de from '../data/lang/de.js'
import fr from '../data/lang/fr.js'
import enDash from '../data/lang/en.dash.js'

const DICTS = { en: { ...en, ...enDash }, de, fr }
export const LANGS = ['en', 'de', 'fr']
const KEY = 'capesafe.lang'

function detect() {
  try {
    const saved = localStorage.getItem(KEY)
    if (LANGS.includes(saved)) return saved
  } catch { /* storage blocked: fall through */ }
  const nav = (typeof navigator !== 'undefined' && navigator.language) || 'en'
  if (nav.startsWith('de')) return 'de'
  if (nav.startsWith('fr')) return 'fr'
  return 'en'
}

let lang = detect()
const listeners = new Set()

export function getLang() { return lang }

export function setLang(code) {
  if (!LANGS.includes(code) || code === lang) return
  lang = code
  try { localStorage.setItem(KEY, code) } catch { /* ignore */ }
  document.documentElement.lang = code
  listeners.forEach((fn) => fn())
}

// Falls back to English, then to the key itself, so a missing string is visible but never blank.
export function t(key, vars) {
  let s = DICTS[lang][key] ?? DICTS.en[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v)
  return s
}

// Re-renders the caller when the language changes.
export function useLang() {
  return useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => listeners.delete(fn) },
    () => lang,
  )
}
