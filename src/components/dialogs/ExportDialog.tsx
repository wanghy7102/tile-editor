import { useState } from 'react'
import { countObjects, countPlacedTiles } from '../../model/grid'
import { exportTiledZip } from '../../export/exportZip'
import { useEditor } from '../../state/editor'

interface ExportDialogProps {
  onClose: () => void
}

/** "Export scene" pop-up: download the scene as a Tiled JSON map in a
 *  single ZIP file, ready to load in Phaser. */
export function ExportDialog({ onClose }: ExportDialogProps) {
  const { state } = useEditor()
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const tileLayers = state.layers.filter((l) => l.kind === 'tile').length
  const objectLayers = state.layers.filter((l) => l.kind === 'object').length

  async function handleExport(): Promise<void> {
    setExporting(true)
    setError('')
    try {
      await exportTiledZip(state)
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
          Download the scene as a Tiled JSON map in a single ZIP file, ready
          to load in Phaser.
        </p>
        <dl className="props-list">
          <div className="props-row">
            <dt>Scene</dt>
            <dd id="exportSceneSize">
              {state.sceneName} · {state.sceneCols} × {state.sceneRows}{' '}
              cells · {state.sceneCols * state.sceneTileW} ×{' '}
              {state.sceneRows * state.sceneTileH} px
            </dd>
          </div>
          <div className="props-row">
            <dt>Layers</dt>
            <dd id="exportLayers">
              {state.layers.length}{' '}
              {state.layers.length === 1 ? 'layer' : 'layers'}
              <span className="props-sub">
                {' '}
                · {tileLayers} tile, {objectLayers} object
              </span>
            </dd>
          </div>
          <div className="props-row">
            <dt>Tiles placed</dt>
            <dd id="exportPlaced">{countPlacedTiles(state.layers)}</dd>
          </div>
          <div className="props-row">
            <dt>Objects</dt>
            <dd id="exportObjects">{countObjects(state.layers)}</dd>
          </div>
        </dl>
        <div className="field">
          <label>Inside the ZIP</label>
          <p className="help-body" style={{ margin: 0 }}>
            <strong>map.json</strong> — the Tiled JSON map: grid size,
            tilesets, tile layers and object layers with their attributes.
            <br />
            <strong>tilesets/</strong> — the tileset image files used by the
            scene, under their original file names.
          </p>
          <p className="help-body" style={{ margin: '6px 0 0' }}>
            In Phaser, load the map with{' '}
            <code>load.tilemapTiledJSON</code>, load each tileset image with{' '}
            <code>load.image</code>, then attach it with{' '}
            <code>map.addTilesetImage</code>.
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
