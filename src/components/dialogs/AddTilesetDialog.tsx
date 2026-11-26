import { useRef, useState } from 'react'
import { looksLikeImage } from '../../state/tilesetLoader'

interface AddTilesetDialogProps {
  tileW: number
  tileH: number
  /** Keep the Add Tileset tile size in sync (file drops use it too). */
  onTileSizeChange: (w: number, h: number) => void
  onAdd: (file: File, tileW: number, tileH: number) => void
  onClose: () => void
}

/** "Add tileset" pop-up: choose an image file and set the size of each
 *  tile in it. The tileset gets its own tab, named after the file. */
export function AddTilesetDialog({
  tileW,
  tileH,
  onTileSizeChange,
  onAdd,
  onClose,
}: AddTilesetDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const widthInputRef = useRef<HTMLInputElement>(null)
  const heightInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')

  function syncTileSize(): void {
    const w = parseInt(widthInputRef.current?.value ?? '', 10)
    const h = parseInt(heightInputRef.current?.value ?? '', 10)
    if (w >= 1 && h >= 1) onTileSizeChange(w, h)
  }

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault()
    const file = fileInputRef.current?.files?.[0]
    if (!file) {
      setError('Choose a tileset image first.')
      fileInputRef.current?.focus()
      return
    }
    if (!looksLikeImage(file)) {
      setError('That file does not look like an image — try a PNG.')
      return
    }
    const tw = parseInt(widthInputRef.current?.value ?? '', 10)
    const th = parseInt(heightInputRef.current?.value ?? '', 10)
    if (!(tw >= 1) || !(th >= 1)) {
      setError('Tile width and height must be whole numbers of at least 1 px.')
      return
    }
    setError('')
    onAdd(file, tw, th)
    onClose()
  }

  return (
    <div
      id="modalOverlay"
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modalTitle"
      >
        <h2 id="modalTitle">Add tileset</h2>
        <p className="modal-sub">
          Choose a tileset image and set the size of each tile in it. It gets
          its own tab, named after the file, alongside any tilesets already
          loaded.
        </p>
        <form id="tilesetForm" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="tilesetInput">Tileset image</label>
            <input
              id="tilesetInput"
              ref={fileInputRef}
              className="upload-input"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp"
              autoFocus
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="tileWidth">Tile width</label>
              <input
                id="tileWidth"
                ref={widthInputRef}
                type="number"
                min="1"
                max="4096"
                step="1"
                defaultValue={tileW}
                inputMode="numeric"
                onChange={syncTileSize}
              />
              <div className="unit">pixels per tile</div>
            </div>
            <div className="field">
              <label htmlFor="tileHeight">Tile height</label>
              <input
                id="tileHeight"
                ref={heightInputRef}
                type="number"
                min="1"
                max="4096"
                step="1"
                defaultValue={tileH}
                inputMode="numeric"
                onChange={syncTileSize}
              />
              <div className="unit">pixels per tile</div>
            </div>
          </div>
          <p id="formError" className="form-error" role="alert">
            {error}
          </p>
          <div className="modal-actions">
            <button
              id="cancelBtn"
              className="btn btn-secondary"
              type="button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button className="btn" type="submit">
              Add tileset
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
