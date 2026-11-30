import type { RefObject } from 'react'
import { useEditor } from '../state/editor'
import type { TilePos } from '../model/types'
import { LayerTab } from './LayerTab'
import { SceneCanvas } from './SceneCanvas'
import { TilePicker } from './TilePicker'

interface LayersPaneProps {
  editingLayerId: number | null
  onEditingLayerChange: (id: number | null) => void
  /** Start renaming a layer (activates it first, if it isn't active). */
  onRenameStart: (id: number) => void
  /** Cell under the pointer while dragging a tile (drop-target outline). */
  hoverCell: TilePos | null
  sceneCanvasRef: RefObject<HTMLCanvasElement | null>
  onHideMenus: () => void
  onSceneContextMenu: (x: number, y: number, cell: TilePos | null) => void
  onLayerContextMenu: (x: number, y: number, layerId: number) => void
  onLayerHelpClick: () => void
  /** The + button was clicked: show the add-layer menu at this spot. */
  onAddLayerClick: (x: number, y: number) => void
  /** An object was clicked: open its properties dialog. */
  onObjectClick: (layerId: number, objectId: number) => void
  /** A tileset square in the tile picker was clicked. */
  onPickTileset: (tilesetId: number) => void
  /** The − button was clicked: confirm removing this layer. */
  onRemoveLayerClick: (layerId: number) => void
}

/** The layer pane: one bordered card holding the layer tab strip on
 *  top and the scene directly below it — no title, the tabs speak for
 *  themselves. */
export function LayersPane({
  editingLayerId,
  onEditingLayerChange,
  onRenameStart,
  hoverCell,
  sceneCanvasRef,
  onHideMenus,
  onSceneContextMenu,
  onLayerContextMenu,
  onLayerHelpClick,
  onAddLayerClick,
  onObjectClick,
  onPickTileset,
  onRemoveLayerClick,
}: LayersPaneProps) {
  const { state, dispatch } = useEditor()

  return (
    <div className="layers-pane">
      <TilePicker onPick={onPickTileset} />
      <div className="layer-tab-list" role="tablist" aria-label="Scene layers">
        {state.layers.map((layer) => (
          <LayerTab
            key={layer.id}
            layer={layer}
            isActive={layer.id === state.activeLayerId}
            isEditing={editingLayerId === layer.id}
            onActivate={() =>
              dispatch({ type: 'SET_ACTIVE_LAYER', id: layer.id })
            }
            onRenameStart={() => onRenameStart(layer.id)}
            onRenameEnd={() => onEditingLayerChange(null)}
            onContextMenu={(x, y) => onLayerContextMenu(x, y, layer.id)}
          />
        ))}
        <div className="layer-actions">
          <button
            id="addLayerBtn"
            className="layer-add"
            type="button"
            aria-label="Add layer"
            title="Add layer"
            aria-haspopup="menu"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              onAddLayerClick(rect.left, rect.bottom + 4)
            }}
          >
            +
          </button>
          <button
            id="removeLayerBtn"
            className="layer-add layer-remove"
            type="button"
            aria-label="Remove active layer"
            title="Remove active layer"
            disabled={state.layers.length <= 1}
            onClick={() => onRemoveLayerClick(state.activeLayerId)}
          >
            −
          </button>
          <button
            id="layerHelpBtn"
            className="layer-help-btn layer-help-desktop"
            type="button"
            aria-label="Show layer help"
            title="Help"
            aria-haspopup="dialog"
            aria-controls="layerHelpOverlay"
            onClick={onLayerHelpClick}
          >
            ?
          </button>
        </div>
      </div>
      <div className="scene-pane-body">
        <div
          id="sceneShell"
          className={'canvas-shell' + (hoverCell ? ' drop-target' : '')}
        >
          <SceneCanvas
            canvasRef={sceneCanvasRef}
            hoverCell={hoverCell}
            onHideMenus={onHideMenus}
            onContextMenu={onSceneContextMenu}
            onObjectClick={onObjectClick}
          />
        </div>
      </div>
    </div>
  )
}
