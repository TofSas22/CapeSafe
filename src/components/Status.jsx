import { t } from '../lib/i18n.js'

// Loading / error / empty states, so no screen is ever blank.
export function Loading() {
  return <p className="state" role="status">{t('common.loading')}</p>
}

export function ErrorState({ onRetry }) {
  return (
    <div className="state" role="alert">
      <p>{t('common.error')}</p>
      {onRetry && <button type="button" className="btn btn-ghost" onClick={onRetry}>{t('common.retry')}</button>}
    </div>
  )
}

export function Empty({ children }) {
  return <p className="state">{children}</p>
}
