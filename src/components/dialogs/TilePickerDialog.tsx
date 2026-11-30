import { useEffect, useRef, useState } from 'react'
import { drawTileset, eventCell } from '../../canvas/drawing'
import type { SelectedTile, Tileset } from '../../model/types'

interface TilePickerDialogProps {
  tileset: Tileset
  onSelect: (tile: SelectedTile, span: { cols: number; rows: number }) => void
  onClose: () => void
}

interface Range {
  c0: number
  r0: number
  c1: number
  r1: number
}

/** Pop-up showing one tileset. Click a cell to pick it, or press and
 *  drag across cells to pick a block (a stamp). Releasing picks and
 *  closes the pop-up. */
export function TilePickerDialog({
  tileset,
  onSelect,
  onClose,
}: TilePickerDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [anchor, setAnchor] = useState<{ col: number; row: number } | null>(
    null,
  )
  const [range, setRange] = useState<Range | null>(null)

  function cellAt(e: React.PointerEvent) {
    const canvas = canvasRef.current
    if (!canvas) return null
    const cell = eventCell(canvas, e, tileset.tileW, tileset.tileH)
    if (!cell) return null
    return {
      col: Math.min(Math.max(cell.col, 0), tileset.cols - 1),
      row: Math.min(Math.max(cell.row, 0), tileset.rows - 1),
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawTileset(tileset, canvas, null)
    if (!range) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.save()
    ctx.fillStyle = 'rgba(224,164,88,.35)'
    ctx.strokeStyle = '#e0a458'
    ctx.lineWidth = 2
    const x = range.c0 * tileset.tileW
    const y = range.r0 * tileset.tileH
    const w = (range.c1 - range.c0 + 1) * tileset.tileW
    const h = (range.r1 - range.r0 + 1) * tileset.tileH
    ctx.fillRect(x, y, w, h)
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2)
    ctx.restore()
  }, [tileset, range])

  function rangeOf(a: { col: number; row: number }, b: { col: number; row: number }): Range {
    return {
      c0: Math.min(a.col, b.col),
      r0: Math.min(a.row, b.row),
      c1: Math.max(a.col, b.col),
      r1: Math.max(a.row, b.row),
    }
  }

  return (
    <div
      id="tilePickerOverlay"
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal tile-picker-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tilePickerTitle"
      >
        <h2 id="tilePickerTitle">{tileset.name}</h2>
        <p className="modal-sub">
          Click a cell, or drag across cells to pick a block.
        </p>
        <div className="tile-picker-scroll">
          <canvas
            ref={canvasRef}
            className="tileset-canvas"
            width={tileset.img.naturalWidth}
            height={tileset.img.naturalHeight}
            aria-label={'Tileset ' + tileset.name + ' — choose a cell'}
            onPointerDown={(e) => {
              const cell = cellAt(e)
              if (!cell) return
              e.preventDefault()
              e.currentTarget.setPointerCapture(e.pointerId)
              setAnchor(cell)
              setRange(rangeOf(cell, cell))
            }}
            onPointerMove={(e) => {
              if (!anchor) return
              const cell = cellAt(e)
              if (cell) setRange(rangeOf(anchor, cell))
            }}
            onPointerUp={(e) => {
              if (!anchor) return
              const cell = cellAt(e) ?? anchor
              const r = rangeOf(anchor, cell)
              setAnchor(null)
              onSelect(
                { tilesetId: tileset.id, col: r.c0, row: r.r0 },
                { cols: r.c1 - r.c0 + 1, rows: r.r1 - r.r0 + 1 },
              )
            }}
            onPointerCancel={() => {
              setAnchor(null)
              setRange(null)
            }}
          />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
