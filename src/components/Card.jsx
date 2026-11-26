export default function Card({ title, note, className = '', children, as: Tag = 'section' }) {
  return (
    <Tag className={`card ${className}`}>
      {(title || note) && (
        <header className="card-head">
          {title && <h2 className="card-title">{title}</h2>}
          {note && <span className="note">{note}</span>}
        </header>
      )}
      {children}
    </Tag>
  )
}
