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

/** An interactive object placed on the scene: a type, a grid position,
 *  the tile used for its picture, and its own attributes. Unlike a tile,
 *  whose attributes belong to its type, an object's attributes belong to
 *  this one instance — so one door can be locked and need the red key
 *  while another door is open. */
export interface PlacedObject {
  id: number
  type: string
  col: number
  row: number
  tilesetId: number
  tileCol: number
  tileRow: number
  properties: Record<string, string | number | boolean>
}

export type ObjectProperties = PlacedObject['properties']

export interface TileLayer {
  id: number
  name: string
  /** false = hidden with the eye icon; hidden layers keep their tiles. */
  visible: boolean
  kind: 'tile'
  grid: Grid
}

export interface ObjectLayer {
  id: number
  name: string
  /** false = hidden with the eye icon; hidden layers keep their objects. */
  visible: boolean
  kind: 'object'
  objects: PlacedObject[]
}

export type Layer = TileLayer | ObjectLayer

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
