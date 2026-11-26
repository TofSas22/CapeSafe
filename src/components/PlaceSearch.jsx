import { useEffect, useId, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { t } from '../lib/i18n.js'

// Accessible search combobox. `onSearch(query)` returns a Promise of places; the screen supplies it.
// Searches after a 700 ms pause (or on Enter), never on every keystroke.
export default function PlaceSearch({ onSearch, onPick }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [active, setActive] = useState(-1)
  const [open, setOpen] = useState(false)
  const listId = useId()
  const seq = useRef(0)

  async function run(q) {
    if (q.trim().length < 2) { setResults([]); setStatus('idle'); return }
    const id = ++seq.current
    setStatus('loading'); setOpen(true)
    try {
      const r = await onSearch(q)
      if (id !== seq.current) return // a newer search started
      setResults(r); setActive(r.length ? 0 : -1); setStatus('done')
    } catch {
      if (id === seq.current) setStatus('error')
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => run(query), 700)
    return () => clearTimeout(timer)
  }, [query]) // `run` only reads the latest props, so it is not a dependency

  function pick(p) {
    setQuery(p.name); setOpen(false); onPick(p)
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(results.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)) }
    else if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && results[active]) pick(results[active]); else run(query)
    }
  }

  const showList = open && query.trim().length >= 2
  return (
    <div className="search">
      <label className="search-box">
        <Icon name="search" size={20} />
        <span className="sr-only">{t('map.search')}</span>
        <input
          type="search" value={query} placeholder={t('map.search_ph')} autoComplete="off" enterKeyHint="search"
          role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }} onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
      </label>
      {showList && (
        <ul id={listId} role="listbox" className="search-list" aria-label={t('map.search')}>
          {status === 'loading' && <li className="search-state" role="presentation">{t('common.loading')}</li>}
          {status === 'error' && <li className="search-state" role="presentation">{t('map.search_error')}</li>}
          {status === 'done' && !results.length && <li className="search-state" role="presentation">{t('map.no_results')}</li>}
          {status === 'done' && results.map((p, i) => (
            <li key={p.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}
              className={`search-opt${i === active ? ' on' : ''}`}
              onMouseDown={(e) => { e.preventDefault(); pick(p) }}>
              <Icon name="pin" size={18} />
              <span><strong>{p.name}</strong>{p.detail && <small>{p.detail}</small>}</span>
            </li>
          ))}
          {status === 'done' && results[0]?.offline && <li className="search-state" role="presentation">{t('map.offline')}</li>}
        </ul>
      )}
    </div>
  )
}
