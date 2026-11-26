// A pill. With onClick it is a toggle button (aria-pressed); without, a plain label.
export default function Chip({ children, selected, onClick, tone, icon }) {
  const cls = `chip${selected ? ' chip-on' : ''}${tone ? ` chip-${tone}` : ''}`
  if (!onClick) return <span className={cls}>{icon}{children}</span>
  return (
    <button type="button" className={cls} aria-pressed={!!selected} onClick={onClick}>
      {icon}{children}
    </button>
  )
}
