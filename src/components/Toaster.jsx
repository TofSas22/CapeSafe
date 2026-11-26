import { useEffect, useState } from 'react'
import { onToast } from '../lib/toast.js'

export default function Toaster() {
  const [items, setItems] = useState([])
  useEffect(() => onToast((item) => {
    setItems((list) => [...list, item])
    setTimeout(() => setItems((list) => list.filter((i) => i.id !== item.id)), 3500)
  }), [])
  return (
    <div className="toaster" role="status" aria-live="polite">
      {items.map((i) => <div key={i.id} className={`toast toast-${i.tone}`}>{i.message}</div>)}
    </div>
  )
}
