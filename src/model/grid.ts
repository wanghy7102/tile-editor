import { SCENE_COLS, SCENE_ROWS } from './constants'
import type { Grid, Layer, Tileset } from './types'

export function makeEmptyGrid(): Grid {
  const grid: Grid = []
  for (let r = 0; r < SCENE_ROWS; r++) {
    const row: Grid[number] = []
    for (let c = 0; c < SCENE_COLS; c++) row.push(null)
    grid.push(row)
  }
  return grid
}

export function gridHasTiles(grid: Grid): boolean {
  for (let r = 0; r < SCENE_ROWS; r++) {
    for (let c = 0; c < SCENE_COLS; c++) {
      if (grid[r][c]) return true
    }
  }
  return false
}

export function sceneHasTiles(layers: Layer[]): boolean {
  return layers.some((layer) => gridHasTiles(layer.grid))
}

export function countPlacedTiles(layers: Layer[]): number {
  let n = 0
  for (const layer of layers) {
    for (let r = 0; r < SCENE_ROWS; r++) {
      for (let c = 0; c < SCENE_COLS; c++) {
        if (layer.grid[r][c]) n++
      }
    }
  }
  return n
}

export function anyLayerCellAt(layers: Layer[], col: number, row: number): boolean {
  return layers.some((layer) => layer.grid[row] && layer.grid[row][col])
}

export function findTileset(tilesets: Tileset[], id: number): Tileset | undefined {
  return tilesets.find((ts) => ts.id === id)
}

export function findLayer(layers: Layer[], id: number): Layer | undefined {
  return layers.find((layer) => layer.id === id)
}

/** ZIP entry names for the tilesets: the original file names, kept under
 *  tilesets/, with path separators stripped and duplicates numbered so
 *  two uploads with the same name don't overwrite each other. */
export function tilesetZipNames(tilesets: Tileset[]): string[] {
  const used: Record<string, boolean> = {}
  return tilesets.map((ts) => {
    const base =
      String(ts.name || 'tileset.png')
        .replace(/[\\/:*?"<>|]/g, '_')
        .replace(/^\.+/, '') || 'tileset.png'
    let name = base
    let n = 2
    while (used[name.toLowerCase()]) {
      const dot = base.lastIndexOf('.')
      name =
        dot > 0
          ? base.slice(0, dot) + ' (' + n + ')' + base.slice(dot)
          : base + ' (' + n + ')'
      n++
    }
    used[name.toLowerCase()] = true
    return 'tilesets/' + name
  })
}
