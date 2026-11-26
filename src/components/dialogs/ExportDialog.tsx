import { useState } from 'react'
import { SCENE_COLS, SCENE_ROWS } from '../../model/constants'
import { countPlacedTiles } from '../../model/grid'
import { exportSceneZip } from '../../export/exportZip'
import { useEditor } from '../../state/editor'

interface ExportDialogProps {
  onClose: () => void
}

/** "Export scene" pop-up: download the scene as a single ZIP file, with
 *  all layers stacked in tab order. */
export function ExportDialog({ onClose }: ExportDialogProps) {
  const { state } = useEditor()
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  async function handleExport(): Promise<void> {
    setExporting(true)
    setError('')
    try {
      await exportSceneZip(state)
      onClose()
    } catch {
      setError('Export failed — the ZIP could not be built. Try again.')
      setExporting(false)
    }
  }

  return (
    <div
      id="exportOverlay"
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exportTitle"
        aria-describedby="exportDesc"
      >
        <h2 id="exportTitle">Export scene</h2>
        <p id="exportDesc" className="modal-sub">
          Download the scene you have built as a single ZIP file, with all
          layers stacked in tab order.
        </p>
        <dl className="props-list">
          <div className="props-row">
            <dt>Scene</dt>
            <dd id="exportSceneSize">
              {SCENE_COLS} × {SCENE_ROWS} cells ·{' '}
              {SCENE_COLS * state.sceneTileW} ×{' '}
              {SCENE_ROWS * state.sceneTileH} px
            </dd>
          </div>
          <div className="props-row">
            <dt>Layers</dt>
            <dd id="exportLayers">
              {state.layers.length}{' '}
              {state.layers.length === 1 ? 'layer' : 'layers'}
            </dd>
          </div>
          <div className="props-row">
            <dt>Tiles placed</dt>
            <dd id="exportPlaced">{countPlacedTiles(state.layers)}</dd>
          </div>
        </dl>
        <div className="field">
          <label>Inside the ZIP</label>
          <p className="help-body" style={{ margin: 0 }}>
            <strong>scene.json</strong> — the map data: grid size, tilesets,
            and every layer&apos;s tiles, ready to load in a game.
            <br />
            <strong>tilesets/</strong> — the tileset image files used by the
            scene, under their original file names.
          </p>
        </div>
        <p id="exportError" className="form-error" role="alert">
          {error}
        </p>
        <div className="modal-actions">
          <button
            id="exportCancelBtn"
            className="btn btn-secondary"
            type="button"
            autoFocus
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            id="exportZipBtn"
            className="btn"
            type="button"
            disabled={exporting}
            onClick={() => void handleExport()}
          >
            Export ZIP
          </button>
        </div>
      </div>
    </div>
  )
}
