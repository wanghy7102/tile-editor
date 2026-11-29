import { useEffect, useRef, type RefObject } from 'react'
import { drawScene, sceneCellAt } from '../canvas/drawing'
import { useEditor } from '../state/editor'
import type { TilePos } from '../model/types'

interface SceneCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>
  /** Cell under the pointer while dragging a tile, for the highlight. */
  hoverCell: TilePos | null
  onHideMenus: () => void
  onContextMenu: (x: number, y: number, cell: TilePos | null) => void
}

/** The scene canvas: paints the selected tile on click/drag, and accepts
 *  tiles dragged from a tileset. Right-click opens the scene menu. */
export function SceneCanvas({
  canvasRef,
  hoverCell,
  onHideMenus,
  onContextMenu,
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
    })
  }, [
    canvasRef,
    state.layers,
    state.tilesets,
    state.sceneTileW,
    state.sceneTileH,
    state.sceneCols,
    state.sceneRows,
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

  function paintAt(e: React.PointerEvent<HTMLCanvasElement>): void {
    const canvas = canvasRef.current
    if (!canvas || !state.selected) return
    const cell = sceneCellAt(
          canvas,
          e,
          state.sceneTileW,
          state.sceneTileH,
          state.sceneCols,
          state.sceneRows,
        )
    if (!cell) return
    dispatch({
      type: 'PLACE_TILE',
      col: cell.col,
      row: cell.row,
      tile: state.selected,
    })
  }

  return (
    <canvas
      id="sceneCanvas"
      ref={canvasRef}
      width={state.sceneCols * state.sceneTileW}
      height={state.sceneRows * state.sceneTileH}
      tabIndex={0}
      aria-label="Scene canvas — drop tiles here to build your scene on the active layer. Right-click for clear and properties options."
      onPointerDown={(e) => {
        if (e.button === 2) return
        onHideMenus()
        if (!state.selected) return
        paintingRef.current = true
        paintAt(e)
      }}
      onPointerMove={(e) => {
        if (paintingRef.current) paintAt(e)
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        onHideMenus()
        const canvas = canvasRef.current
        const cell = canvas
          ? sceneCellAt(
          canvas,
          e,
          state.sceneTileW,
          state.sceneTileH,
          state.sceneCols,
          state.sceneRows,
        )
          : null
        // Show the menu even if the click is just outside a cell, anchored to the scene.
        onContextMenu(e.clientX, e.clientY, cell)
      }}
    />
  )
}
