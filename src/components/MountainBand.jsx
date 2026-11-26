import { LANGS, getLang, setLang, t } from '../lib/i18n.js'

// Teal header band: flat Table Mountain silhouette, a yellow sun and the language switcher.
// `overlap`: the first card below is pulled up over the band, so the mountain is lifted above it.
export default function MountainBand({ children, overlap = false }) {
  return (
    <header className={`band${overlap ? ' band-overlap' : ''}`}>
      <LangSwitch />
      <div className="band-content">{children}</div>
      <svg className="band-art" viewBox="0 0 430 90" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="398" cy="22" r="17" fill="var(--yellow)" />
        {/* Seen from the city: Devil's Peak, the flat table, then Lion's Head on the right. */}
        <path d="M0 90V64l26-8 24-24 14-4 12 7 18-12h166l14 6 22 15 16-4 12-13c7-9 17-8 22 2l8 16 30 12 30 4v26z" fill="#0B3F4B" />
        <path d="M0 90V78l70-6 80 4 90-6 100 6 90-4v18z" fill="#072E37" />
      </svg>
    </header>
  )
}

export function LangSwitch() {
  const current = getLang()
  return (
    <div className="lang" role="group" aria-label={t('lang.label')}>
      {LANGS.map((l) => (
        <button key={l} type="button" className={`lang-btn${l === current ? ' lang-on' : ''}`}
          aria-pressed={l === current} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
