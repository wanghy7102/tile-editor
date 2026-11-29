import type { RefObject } from 'react'
import { useEditor } from '../state/editor'
import type { TilePos } from '../model/types'
import { LayerTab } from './LayerTab'
import { SceneCanvas } from './SceneCanvas'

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
}

/** The layer pane: one bordered card with a Layer(s) title, the layer
 *  tab strip below it, and the scene directly below that. */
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
}: LayersPaneProps) {
  const { state, dispatch } = useEditor()

  return (
    <div className="layers-pane">
      <h2 className="pane-title">Layer(s)</h2>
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
        <button
          id="addLayerBtn"
          className="layer-add"
          type="button"
          aria-label="Add layer"
          title="Add layer"
          onClick={() => dispatch({ type: 'ADD_LAYER' })}
        >
          +
        </button>
        <button
          id="layerHelpBtn"
          className="layer-help-btn"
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
          />
        </div>
      </div>
    </div>
  )
}
