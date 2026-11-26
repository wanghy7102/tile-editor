interface ConfirmDialogProps {
  overlayId: string
  titleId: string
  descId: string
  title: string
  description: string
  confirmLabel: string
  cancelBtnId: string
  confirmBtnId: string
  onConfirm: () => void
  onCancel: () => void
}

/** Generic "are you sure?" pop-up. Cancel is focused on open. */
export function ConfirmDialog({
  overlayId,
  titleId,
  descId,
  title,
  description,
  confirmLabel,
  cancelBtnId,
  confirmBtnId,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div
      id={overlayId}
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
      >
        <h2 id={titleId}>{title}</h2>
        <p id={descId} className="modal-sub">
          {description}
        </p>
        <div className="modal-actions">
          <button
            id={cancelBtnId}
            className="btn btn-secondary"
            type="button"
            autoFocus
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            id={confirmBtnId}
            className="btn btn-danger"
            type="button"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
