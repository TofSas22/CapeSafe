import Icon from './Icon.jsx'
import { t } from '../lib/i18n.js'

export default function SosButton() {
  return (
    <a href="#/sos" className="sos-pill">
      <Icon name="phone" />
      <span>{t('sos.button')}</span>
    </a>
  )
}
