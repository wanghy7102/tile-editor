import { useEffect, useRef } from 'react'
import { useEditor } from '../state/editor'
import type { Tileset } from '../model/types'

const THUMB = 40

/** A square thumbnail for one tileset: the whole image, or — when this
 *  tileset holds the active tile — the picked cell (block). */
function TilesetThumb({ tileset }: { tileset: Tileset }) {
  const { state } = useEditor()
  const ref = useRef<HTMLCanvasElement>(null)
  const sel =
    state.selected && state.selected.tilesetId === tileset.id
      ? state.selected
      : null
  const span = state.selectedSpan ?? { cols: 1, rows: 1 }

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, THUMB, THUMB)
    ctx.imageSmoothingEnabled = false
    const sx = sel ? sel.col * tileset.tileW : 0
    const sy = sel ? sel.row * tileset.tileH : 0
    const sw = sel ? span.cols * tileset.tileW : tileset.img.naturalWidth
    const sh = sel ? span.rows * tileset.tileH : tileset.img.naturalHeight
    const scale = Math.min(THUMB / sw, THUMB / sh)
    const dw = sw * scale
    const dh = sh * scale
    ctx.drawImage(
      tileset.img,
      sx,
      sy,
      sw,
      sh,
      (THUMB - dw) / 2,
      (THUMB - dh) / 2,
      dw,
      dh,
    )
  }, [tileset, sel, span.cols, span.rows])

  return <canvas ref={ref} width={THUMB} height={THUMB} aria-hidden="true" />
}

interface TilePickerProps {
  onPick: (tilesetId: number) => void
}

/** Paint-style tile picker: one square per tileset. Clicking a square
 *  opens a pop-up to choose a cell (or a block of cells) in it. */
export function TilePicker({ onPick }: TilePickerProps) {
  const { state } = useEditor()
  return (
    <div className="tile-picker" role="toolbar" aria-label="Tile picker">
      {state.tilesets.length === 0 && (
        <span className="tile-picker-empty">
          No tilesets yet — add one in the Tilesets tab.
        </span>
      )}
      {state.tilesets.map((ts) => (
        <button
          key={ts.id}
          type="button"
          className="tile-picker-square"
          aria-label={'Pick a tile from ' + ts.name}
          aria-pressed={state.selected?.tilesetId === ts.id}
          title={ts.name}
          onClick={() => onPick(ts.id)}
        >
          <TilesetThumb tileset={ts} />
        </button>
      ))}
    </div>
  )
}
