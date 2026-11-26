import { useEffect, useRef } from 'react'
import { drawTileset, eventCell } from '../canvas/drawing'
import { useEditor } from '../state/editor'
import type { SelectedTile, Tileset } from '../model/types'

interface TilesetCanvasProps {
  tileset: Tileset
  /** A cell was pressed: select it and start dragging it to the scene. */
  onCellPointerDown: (tile: SelectedTile, e: React.PointerEvent) => void
}

/** The active tileset's canvas. Click a cell to select it; drag a cell
 *  onto the scene to place it. */
export function TilesetCanvas({ tileset, onCellPointerDown }: TilesetCanvasProps) {
  const { state } = useEditor()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawTileset(tileset, canvas, state.selected)
  }, [tileset, state.selected])

  return (
    <canvas
      ref={canvasRef}
      className="tileset-canvas"
      width={tileset.img.naturalWidth}
      height={tileset.img.naturalHeight}
      aria-label={'Tileset ' + tileset.name + ' — drag a cell from here onto the scene'}
      onPointerDown={(e) => {
        const canvas = canvasRef.current
        if (!canvas) return
        const cell = eventCell(canvas, e, tileset.tileW, tileset.tileH)
        if (
          !cell ||
          cell.col < 0 ||
          cell.row < 0 ||
          cell.col >= tileset.cols ||
          cell.row >= tileset.rows
        ) {
          return
        }
        e.preventDefault()
        onCellPointerDown(
          { tilesetId: tileset.id, col: cell.col, row: cell.row },
          e,
        )
      }}
    />
  )
}
