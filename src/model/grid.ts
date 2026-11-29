import { SCENE_COLS, SCENE_ROWS } from './constants'
import type {
  Grid,
  Layer,
  ObjectLayer,
  PlacedObject,
  Tileset,
} from './types'

export function makeEmptyGrid(
  cols: number = SCENE_COLS,
  rows: number = SCENE_ROWS,
): Grid {
  const grid: Grid = []
  for (let r = 0; r < rows; r++) {
    const row: Grid[number] = []
    for (let c = 0; c < cols; c++) row.push(null)
    grid.push(row)
  }
  return grid
}

export function gridHasTiles(grid: Grid): boolean {
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c]) return true
    }
  }
  return false
}

export function sceneHasContent(layers: Layer[]): boolean {
  return layers.some((layer) =>
    layer.kind === 'tile'
      ? gridHasTiles(layer.grid)
      : layer.objects.length > 0,
  )
}

/** True when any layer (tile or object) has something placed on it. */
export function sceneHasTiles(layers: Layer[]): boolean {
  return sceneHasContent(layers)
}

export function countPlacedTiles(layers: Layer[]): number {
  let n = 0
  for (const layer of layers) {
    if (layer.kind !== 'tile') continue
    for (let r = 0; r < layer.grid.length; r++) {
      for (let c = 0; c < layer.grid[r].length; c++) {
        if (layer.grid[r][c]) n++
      }
    }
  }
  return n
}

export function countObjects(layers: Layer[]): number {
  let n = 0
  for (const layer of layers) {
    if (layer.kind === 'object') n += layer.objects.length
  }
  return n
}

/** The object on an object layer at a grid cell, if there is one. */
export function objectAtLayer(
  layer: ObjectLayer,
  col: number,
  row: number,
): PlacedObject | undefined {
  return layer.objects.find((obj) => obj.col === col && obj.row === row)
}

/** The object at a grid cell on any object layer, with its layer. */
export function objectAt(
  layers: Layer[],
  col: number,
  row: number,
): { layer: ObjectLayer; object: PlacedObject } | undefined {
  for (const layer of layers) {
    if (layer.kind !== 'object') continue
    const object = objectAtLayer(layer, col, row)
    if (object) return { layer, object }
  }
  return undefined
}

export function anyLayerCellAt(layers: Layer[], col: number, row: number): boolean {
  return layers.some(
    (layer) =>
      layer.kind === 'tile' && layer.grid[row] && layer.grid[row][col],
  )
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
