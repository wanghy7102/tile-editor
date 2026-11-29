import { findTileset } from '../model/grid'
import type { Layer, SelectedTile, TilePos, Tileset } from '../model/types'

export function accentColor(): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue('--accent')
      .trim() || '#b06f10'
  )
}

export function drawGridLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stepX: number,
  stepY: number,
): void {
  if (stepX < 1 || stepY < 1) return
  ctx.save()
  ctx.strokeStyle = 'rgba(128,128,128,0.5)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = stepX; x < w; x += stepX) {
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, h)
  }
  for (let y = stepY; y < h; y += stepY) {
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(w, y + 0.5)
  }
  ctx.stroke()
  ctx.restore()
}

/** Draw a tileset's image, grid lines, and the selected-cell highlight. */
export function drawTileset(
  ts: Tileset,
  canvas: HTMLCanvasElement,
  selected: SelectedTile | null,
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(ts.img, 0, 0)
  drawGridLines(ctx, canvas.width, canvas.height, ts.tileW, ts.tileH)
  if (selected && selected.tilesetId === ts.id) {
    ctx.save()
    ctx.strokeStyle = accentColor()
    ctx.lineWidth = 2
    ctx.strokeRect(
      selected.col * ts.tileW + 1,
      selected.row * ts.tileH + 1,
      ts.tileW - 2,
      ts.tileH - 2,
    )
    ctx.restore()
  }
}

export interface DrawSceneOptions {
  layers: Layer[]
  tilesets: Tileset[]
  sceneTileW: number
  sceneTileH: number
  hover: TilePos | null
  selectedObject?: { layerId: number; objectId: number } | null
}

/** Draw the scene: every visible layer stacked in tab order (first tab at
 *  the bottom) — tile layers paint their grids, object layers paint each
 *  object's tile picture — then grid lines, the drag-hover highlight,
 *  and the selected object's outline. */
export function drawScene(canvas: HTMLCanvasElement, opts: DrawSceneOptions): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { layers, tilesets, sceneTileW, sceneTileH, hover, selectedObject } = opts
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  for (const layer of layers) {
    if (layer.visible === false) continue
    if (layer.kind === 'tile') {
      for (let r = 0; r < layer.grid.length; r++) {
        for (let c = 0; c < layer.grid[r].length; c++) {
          const cell = layer.grid[r][c]
          if (cell) {
            const ts = findTileset(tilesets, cell.tilesetId)
            if (ts) {
              ctx.drawImage(
                ts.img,
                cell.col * ts.tileW,
                cell.row * ts.tileH,
                ts.tileW,
                ts.tileH,
                c * sceneTileW,
                r * sceneTileH,
                sceneTileW,
                sceneTileH,
              )
            }
          }
        }
      }
    } else {
      for (const obj of layer.objects) {
        const ts = findTileset(tilesets, obj.tilesetId)
        if (ts) {
          ctx.drawImage(
            ts.img,
            obj.tileCol * ts.tileW,
            obj.tileRow * ts.tileH,
            ts.tileW,
            ts.tileH,
            obj.col * sceneTileW,
            obj.row * sceneTileH,
            sceneTileW,
            sceneTileH,
          )
        }
      }
    }
  }
  drawGridLines(ctx, canvas.width, canvas.height, sceneTileW, sceneTileH)
  if (hover) {
    ctx.save()
    ctx.strokeStyle = accentColor()
    ctx.lineWidth = 2
    ctx.strokeRect(
      hover.col * sceneTileW + 1,
      hover.row * sceneTileH + 1,
      sceneTileW - 2,
      sceneTileH - 2,
    )
    ctx.restore()
  }
  if (selectedObject) {
    for (const layer of layers) {
      if (layer.kind !== 'object' || layer.id !== selectedObject.layerId) {
        continue
      }
      const obj = layer.objects.find((o) => o.id === selectedObject.objectId)
      if (!obj) continue
      ctx.save()
      ctx.strokeStyle = accentColor()
      ctx.lineWidth = 3
      ctx.strokeRect(
        obj.col * sceneTileW + 1.5,
        obj.row * sceneTileH + 1.5,
        sceneTileW - 3,
        sceneTileH - 3,
      )
      ctx.restore()
    }
  }
}

/** Convert a pointer event on a canvas to a tile cell (or null if the
 *  canvas has no size). Coordinates are in canvas pixels, not CSS pixels. */
export function eventCell(
  canvas: HTMLCanvasElement,
  e: { clientX: number; clientY: number },
  cellW: number,
  cellH: number,
): TilePos | null {
  const rect = canvas.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return null
  const x = (e.clientX - rect.left) * (canvas.width / rect.width)
  const y = (e.clientY - rect.top) * (canvas.height / rect.height)
  return { col: Math.floor(x / cellW), row: Math.floor(y / cellH) }
}

/** The scene cell under a pointer event, or null when outside the grid. */
export function sceneCellAt(
  canvas: HTMLCanvasElement,
  e: { clientX: number; clientY: number },
  sceneTileW: number,
  sceneTileH: number,
  sceneCols: number,
  sceneRows: number,
): TilePos | null {
  const cell = eventCell(canvas, e, sceneTileW, sceneTileH)
  if (!cell) return null
  if (
    cell.col < 0 ||
    cell.row < 0 ||
    cell.col >= sceneCols ||
    cell.row >= sceneRows
  ) {
    return null
  }
  return cell
}
