import { useEffect, useRef, type RefObject } from 'react'
import { drawScene, sceneCellAt } from '../canvas/drawing'
import { objectAtLayer } from '../model/grid'
import { useEditor } from '../state/editor'
import type { TilePos } from '../model/types'

interface SceneCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>
  /** Cell under the pointer while dragging a tile, for the highlight. */
  hoverCell: TilePos | null
  onHideMenus: () => void
  onContextMenu: (x: number, y: number, cell: TilePos | null) => void
  /** An object was clicked: open its properties dialog. */
  onObjectClick: (layerId: number, objectId: number) => void
}

/** The scene canvas. On a tile layer it paints the selected tile on
 *  click/drag and accepts tiles dragged from a tileset. On an object
 *  layer, clicking an object selects it and opens its properties;
 *  clicking an empty cell with a tile selected places an object there.
 *  Right-click opens the scene menu; Delete removes the selected object. */
export function SceneCanvas({
  canvasRef,
  hoverCell,
  onHideMenus,
  onContextMenu,
  onObjectClick,
}: SceneCanvasProps) {
  const { state, dispatch } = useEditor()
  const paintingRef = useRef(false)

  // Redraw whenever anything the scene shows changes. Resizing the
  // canvas (when the tile size changes) clears it, so draw right after.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = state.sceneCols * state.sceneTileW
    const h = state.sceneRows * state.sceneTileH
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    drawScene(canvas, {
      layers: state.layers,
      tilesets: state.tilesets,
      sceneTileW: state.sceneTileW,
      sceneTileH: state.sceneTileH,
      hover: hoverCell,
      selectedObject: state.selectedObject,
    })
  }, [
    canvasRef,
    state.layers,
    state.tilesets,
    state.sceneTileW,
    state.sceneTileH,
    state.sceneCols,
    state.sceneRows,
    state.selectedObject,
    hoverCell,
  ])

  // Painting ends on any pointer release, even off the canvas.
  useEffect(() => {
    const onUp = () => {
      paintingRef.current = false
    }
    document.addEventListener('pointerup', onUp)
    return () => document.removeEventListener('pointerup', onUp)
  }, [])

  function cellAt(e: { clientX: number; clientY: number }): TilePos | null {
    const canvas = canvasRef.current
    if (!canvas) return null
    return sceneCellAt(
      canvas,
      e,
      state.sceneTileW,
      state.sceneTileH,
      state.sceneCols,
      state.sceneRows,
    )
  }

  function paintAt(e: React.PointerEvent<HTMLCanvasElement>): void {
    const canvas = canvasRef.current
    if (!canvas || !state.selected) return
    const cell = cellAt(e)
    if (!cell) return
    dispatch({
      type: 'PLACE_TILE',
      col: cell.col,
      row: cell.row,
      tile: state.selected,
      span: state.selectedSpan,
    })
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>): void {
    if (e.button === 2) return
    onHideMenus()
    const layer = state.layers.find(
      (l) => l.id === state.activeLayerId,
    )
    if (!layer) return
    if (layer.kind === 'object') {
      const cell = cellAt(e)
      if (!cell) return
      const object = objectAtLayer(layer, cell.col, cell.row)
      if (object) {
        dispatch({
          type: 'SELECT_OBJECT',
          selection: { layerId: layer.id, objectId: object.id },
        })
        onObjectClick(layer.id, object.id)
        return
      }
      if (state.selected) {
        dispatch({
          type: 'PLACE_OBJECT',
          col: cell.col,
          row: cell.row,
          tile: state.selected,
        })
        return
      }
      dispatch({ type: 'SELECT_OBJECT', selection: null })
      return
    }
    if (!state.selected) return
    paintingRef.current = true
    paintAt(e)
  }

  return (
    <canvas
      id="sceneCanvas"
      ref={canvasRef}
      width={state.sceneCols * state.sceneTileW}
      height={state.sceneRows * state.sceneTileH}
      tabIndex={0}
      aria-label="Scene canvas — drop tiles here to build your scene on the active layer. Right-click for clear and properties options."
      onPointerDown={handlePointerDown}
      onPointerMove={(e) => {
        if (paintingRef.current) paintAt(e)
      }}
      onKeyDown={(e) => {
        if (
          (e.key === 'Delete' || e.key === 'Backspace') &&
          state.selectedObject
        ) {
          e.preventDefault()
          dispatch({
            type: 'REMOVE_OBJECT',
            layerId: state.selectedObject.layerId,
            objectId: state.selectedObject.objectId,
          })
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        onHideMenus()
        const cell = cellAt(e)
        // Show the menu even if the click is just outside a cell, anchored to the scene.
        onContextMenu(e.clientX, e.clientY, cell)
      }}
    />
  )
}
