import { useEffect, useRef } from 'react'
import { useEditor } from '../state/editor'
import type { SelectedTile } from '../model/types'

interface DragGhostProps {
  tile: SelectedTile
  x: number
  y: number
}

/** The tile image that follows the pointer while dragging a tileset cell
 *  onto the scene. */
export function DragGhost({ tile, x, y }: DragGhostProps) {
  const { state } = useEditor()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ts = state.tilesets.find((t) => t.id === tile.tilesetId)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !ts) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(
      ts.img,
      tile.col * ts.tileW,
      tile.row * ts.tileH,
      ts.tileW,
      ts.tileH,
      0,
      0,
      ts.tileW,
      ts.tileH,
    )
  }, [ts, tile])

  if (!ts) return null
  const w = Math.max(ts.tileW, 28)
  const h = Math.max(ts.tileH, 28)
  return (
    <canvas
      ref={canvasRef}
      className="drag-ghost"
      width={ts.tileW}
      height={ts.tileH}
      style={{ left: x - w / 2, top: y - h / 2, width: w, height: h }}
    />
  )
}
