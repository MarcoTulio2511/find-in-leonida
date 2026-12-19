import { useProgress } from '../lib/ProgressContext.jsx'

/** Mostra `children` só depois que o usuário toca em Revelar (ou com spoilers ligados). */
export default function Hidden({ id, placeholder = 'Oculto', children, inline = true }) {
  const { isRevealed, reveal } = useProgress()
  if (isRevealed(id)) return children
  const Tag = inline ? 'span' : 'div'
  return (
    <Tag className="hidden-text">
      <span className="hidden-text__ph">{placeholder}</span>
      <button
        type="button"
        className="link link--small"
        onClick={(e) => {
          e.stopPropagation()
          reveal(id)
        }}
      >
        Revelar
      </button>
    </Tag>
  )
}
