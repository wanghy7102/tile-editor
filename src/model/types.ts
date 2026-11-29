/** A tile placed on the scene: which tileset it came from and its cell in it. */
export interface PlacedTile {
  tilesetId: number
  col: number
  row: number
}

/** A selected tile in a tileset — same shape as a placed tile. */
export type SelectedTile = PlacedTile

/** One cell of a layer grid: empty, or a tile reference. */
export type Cell = PlacedTile | null

export type Grid = Cell[][]

export interface Layer {
  id: number
  name: string
  /** false = hidden with the eye icon; hidden layers keep their tiles. */
  visible: boolean
  grid: Grid
}

export interface Tileset {
  id: number
  /** Original uploaded file name — also the tab label. */
  name: string
  /** Original uploaded file, kept so exports can reuse its exact bytes. */
  file: File | null
  img: HTMLImageElement
  url: string
  tileW: number
  tileH: number
  cols: number
  rows: number
  size: number
}

/** A cell position on the scene or in a tileset, in tile units. */
export interface TilePos {
  col: number
  row: number
}

/* ---- scene.json (export format) ---- */

export interface SceneJsonTileset {
  index: number
  name: string
  file: string
  tileWidth: number
  tileHeight: number
  columns: number
  rows: number
  imageWidth: number
  imageHeight: number
}

export interface SceneJsonCell {
  tileset: number
  col: number
  row: number
}

export interface SceneJsonLayer {
  name: string
  visible: boolean
  tiles: (SceneJsonCell | null)[][]
}

export interface SceneJson {
  format: 'tile-editor-scene'
  version: 1
  exportedAt: string
  name: string
  grid: {
    columns: number
    rows: number
    tileWidth: number
    tileHeight: number
  }
  tilesets: SceneJsonTileset[]
  layers: SceneJsonLayer[]
}
