// Tiny toast store (instead of alert()). Render <Toaster/> once in App.
const listeners = new Set()
let nextId = 1

export function toast(message, tone = 'info') {
  const item = { id: nextId++, message, tone }
  listeners.forEach((fn) => fn(item))
}

export function onToast(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
