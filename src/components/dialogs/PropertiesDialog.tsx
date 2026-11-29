import { anyLayerCellAt, countObjects, countPlacedTiles, objectAt } from '../../model/grid'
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
  const total = state.sceneCols * state.sceneRows
  const placed = countPlacedTiles(state.layers)
  const activeLayer = state.layers.find(
    (layer) => layer.id === state.activeLayerId,
  )
  const showCell =
    cell !== null &&
    cell.col >= 0 &&
    cell.row >= 0 &&
    cell.col < state.sceneCols &&
    cell.row < state.sceneRows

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
              {state.sceneCols} columns × {state.sceneRows} rows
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
              {state.sceneCols * state.sceneTileW} × {state.sceneRows * state.sceneTileH}{' '}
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
            <dt>Objects</dt>
            <dd id="propObjects">{countObjects(state.layers)}</dd>
          </div>
          <div className="props-row">
            <dt>Layers</dt>
            <dd id="propLayers">
              {state.layers.length}
              <span className="props-sub">
                {' '}
                · {state.layers.filter((l) => l.kind === 'tile').length} tile,{' '}
                {state.layers.filter((l) => l.kind === 'object').length}{' '}
                object · active: {activeLayer ? activeLayer.name : '—'}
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
                  : objectAt(state.layers, cell.col, cell.row)
                    ? ` · has an object (${objectAt(state.layers, cell.col, cell.row)?.object.type || 'no type'})`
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
