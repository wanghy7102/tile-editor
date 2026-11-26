import { SCENE_COLS, SCENE_ROWS } from '../../model/constants'
import { anyLayerCellAt, countPlacedTiles } from '../../model/grid'
import { useEditor } from '../../state/editor'
import type { TilePos } from '../../model/types'

interface PropertiesDialogProps {
  /** The right-clicked cell, if the menu was opened on the scene. */
  cell: TilePos | null
  onClose: () => void
}

/** "Scene properties" pop-up: dimensions and tile size for this scene. */
export function PropertiesDialog({ cell, onClose }: PropertiesDialogProps) {
  const { state } = useEditor()
  const total = SCENE_COLS * SCENE_ROWS
  const placed = countPlacedTiles(state.layers)
  const activeLayer = state.layers.find(
    (layer) => layer.id === state.activeLayerId,
  )
  const showCell =
    cell !== null &&
    cell.col >= 0 &&
    cell.row >= 0 &&
    cell.col < SCENE_COLS &&
    cell.row < SCENE_ROWS

  return (
    <div
      id="propsOverlay"
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="propsTitle"
      >
        <h2 id="propsTitle">Scene properties</h2>
        <p className="modal-sub">Dimensions and tile size for this scene.</p>
        <dl className="props-list">
          <div className="props-row">
            <dt>Grid dimensions</dt>
            <dd id="propGrid">
              {SCENE_COLS} columns × {SCENE_ROWS} rows
            </dd>
          </div>
          <div className="props-row">
            <dt>Total cells</dt>
            <dd id="propTotal">{total} cells</dd>
          </div>
          <div className="props-row">
            <dt>Tile size</dt>
            <dd id="propTileSize">
              {state.sceneTileW} × {state.sceneTileH} px
            </dd>
          </div>
          <div className="props-row">
            <dt>Scene size</dt>
            <dd id="propSceneSize">
              {SCENE_COLS * state.sceneTileW} × {SCENE_ROWS * state.sceneTileH}{' '}
              px
            </dd>
          </div>
          <div className="props-row">
            <dt>Tiles placed</dt>
            <dd id="propPlaced">
              {placed} of {total}
              <span className="props-sub"> · {total - placed} empty</span>
            </dd>
          </div>
          <div className="props-row">
            <dt>Layers</dt>
            <dd id="propLayers">
              {state.layers.length}
              <span className="props-sub">
                {' '}
                · active: {activeLayer ? activeLayer.name : '—'}
              </span>
            </dd>
          </div>
          <div className="props-row">
            <dt>Tilesets loaded</dt>
            <dd id="propTilesets">{state.tilesets.length}</dd>
          </div>
          {showCell && (
            <div className="props-row" id="propCellRow">
              <dt>Right-clicked cell</dt>
              <dd id="propCell">
                Column {cell.col + 1}, row {cell.row + 1}
                {anyLayerCellAt(state.layers, cell.col, cell.row)
                  ? ' · has a tile'
                  : ' · empty'}
              </dd>
            </div>
          )}
        </dl>
        <div className="modal-actions">
          <button
            id="propsCloseBtn"
            className="btn"
            type="button"
            autoFocus
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
