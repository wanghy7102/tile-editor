import type { ReactNode } from 'react'

interface HelpDialogProps {
  overlayId: string
  titleId: string
  title: string
  onClose: () => void
  children: ReactNode
}

/** Generic message pop-up with a title, a body and a Close button. */
export function HelpDialog({
  overlayId,
  titleId,
  title,
  onClose,
  children,
}: HelpDialogProps) {
  return (
    <div
      id={overlayId}
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId}>{title}</h2>
        <div className="help-body">{children}</div>
        <div className="modal-actions">
          <button className="btn" type="button" autoFocus onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
