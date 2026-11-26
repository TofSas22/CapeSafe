import { useEffect, useState } from 'react'

const current = () => window.location.hash.replace(/^#/, '') || '/'

// Returns the current hash path, e.g. "/area/lionshead".
export function useHashRoute() {
  const [path, setPath] = useState(current)
  useEffect(() => {
    const onChange = () => { setPath(current()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return path
}

export function navigate(path) {
  window.location.hash = path
}

// match('/area/:id', '/area/cbd') -> { id: 'cbd' }; no match -> null
export function match(pattern, path) {
  const p = pattern.split('/'), a = path.split('/')
  if (p.length !== a.length) return null
  const params = {}
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(a[i])
    else if (p[i] !== a[i]) return null
  }
  return params
}
