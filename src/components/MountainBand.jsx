import { LANGS, getLang, setLang, t } from '../lib/i18n.js'

// Teal header band: flat Table Mountain silhouette, a yellow sun and the language switcher.
export default function MountainBand({ children }) {
  return (
    <header className="band">
      <LangSwitch />
      <div className="band-content">{children}</div>
      <svg className="band-art" viewBox="0 0 430 90" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="340" cy="34" r="22" fill="var(--yellow)" />
        <path d="M0 90V70l40-14 30 6 34-22 26 4h120l26-6 24 14 40-10 34 18 56 6v24z" fill="var(--teal-dark)" />
        <path d="M0 90V80l70-6 80 4 90-6 100 6 90-4v16z" fill="#0B3F4B" />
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
