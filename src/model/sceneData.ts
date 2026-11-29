import { MAX_SCENE_COLS, MAX_SCENE_ROWS } from './constants'
import type {
  Layer,
  ObjectProperties,
  Tileset,
} from './types'

/* ---- Tiled JSON (the map format Phaser loads natively) ---- */

export interface TiledProperty {
  name: string
  type: 'string' | 'bool' | 'int' | 'float'
  value: string | boolean | number
}

export interface TiledTileset {
  columns: number
  firstgid: number
  image: string
  imageheight: number
  imagewidth: number
  margin: 0
  name: string
  spacing: 0
  tilecount: number
  tileheight: number
  tilewidth: number
}

export interface TiledTileLayer {
  data: number[]
  height: number
  id: number
  name: string
  opacity: 1
  type: 'tilelayer'
  visible: boolean
  width: number
  x: 0
  y: 0
}

export interface TiledObject {
  gid: number
  height: number
  id: number
  name: string
  properties: TiledProperty[]
  rotation: 0
  type: string
  visible: boolean
  width: number
  x: number
  y: number
}

export interface TiledObjectLayer {
  draworder: 'topdown'
  id: number
  name: string
  objects: TiledObject[]
  opacity: 1
  type: 'objectgroup'
  visible: boolean
  x: 0
  y: 0
}

export type TiledLayer = TiledTileLayer | TiledObjectLayer

export interface TiledMap {
  compressionlevel: -1
  height: number
  infinite: false
  layers: TiledLayer[]
  nextlayerid: number
  nextobjectid: number
  orientation: 'orthogonal'
  properties: TiledProperty[]
  renderorder: 'right-down'
  tiledversion: string
  tileheight: number
  tilesets: TiledTileset[]
  tilewidth: number
  type: 'map'
  version: string
  width: number
}

export interface TiledMapInput {
  name: string
  tilesets: Tileset[]
  layers: Layer[]
  sceneTileW: number
  sceneTileH: number
  sceneCols: number
  sceneRows: number
}

/** firstgid for each tileset, in order: the first starts at 1, each
 *  next starts after the previous tileset's tiles. */
export function firstGids(tilesets: Tileset[]): number[] {
  const gids: number[] = []
  let next = 1
  for (const ts of tilesets) {
    gids.push(next)
    next += ts.cols * ts.rows
  }
  return gids
}

/** Global tile id for a cell in a tileset. */
export function gidForTile(
  firstgid: number,
  cols: number,
  col: number,
  row: number,
): number {
  return firstgid + row * cols + col
}

/** Which tileset and cell a global tile id refers to, or null when the
 *  id is empty (0) or outside every tileset. */
export function tileForGid(
  gid: number,
  tilesets: Tileset[],
  gids: number[],
): { tilesetIndex: number; col: number; row: number } | null {
  if (!Number.isInteger(gid) || gid < 1) return null
  for (let i = tilesets.length - 1; i >= 0; i--) {
    if (gid >= gids[i]) {
      const local = gid - gids[i]
      const ts = tilesets[i]
      const col = local % ts.cols
      const row = Math.floor(local / ts.cols)
      if (row >= ts.rows) return null
      return { tilesetIndex: i, col, row }
    }
  }
  return null
}

/** An object's attributes as a Tiled properties list. */
export function propertiesToTiled(
  props: ObjectProperties,
): TiledProperty[] {
  return Object.entries(props).map(([name, value]) => {
    if (typeof value === 'boolean') {
      return { name, type: 'bool' as const, value }
    }
    if (typeof value === 'number') {
      return Number.isInteger(value)
        ? { name, type: 'int' as const, value }
        : { name, type: 'float' as const, value }
    }
    return { name, type: 'string' as const, value: String(value) }
  })
}

/** A Tiled properties list as an object's attributes. Unknown or
 *  unsupported values are skipped. */
export function propertiesFromTiled(props: unknown): ObjectProperties {
  const out: ObjectProperties = {}
  if (!Array.isArray(props)) return out
  for (const p of props) {
    if (!p || typeof p !== 'object') continue
    const rec = p as Record<string, unknown>
    if (typeof rec.name !== 'string' || !rec.name) continue
    const v = rec.value
    if (typeof v === 'string' || typeof v === 'boolean') out[rec.name] = v
    else if (typeof v === 'number' && Number.isFinite(v)) out[rec.name] = v
  }
  return out
}

/** Build the Tiled JSON map for export. `zipNames` are the tilesets/
 *  entry names, in the same order as `tilesets`. Tile layers become
 *  flat gid arrays; object layers become object groups with pixel
 *  positions and properties lists. The scene name is kept as a
 *  map-level property so Import can restore it. */
export function buildTiledMap(
  {
    name,
    tilesets,
    layers,
    sceneTileW,
    sceneTileH,
    sceneCols,
    sceneRows,
  }: TiledMapInput,
  zipNames: string[] | null,
): TiledMap {
  const gids = firstGids(tilesets)
  const tiledTilesets: TiledTileset[] = tilesets.map((ts, i) => ({
    columns: ts.cols,
    firstgid: gids[i],
    image: zipNames ? zipNames[i] : ts.name,
    imageheight: ts.img.naturalHeight,
    imagewidth: ts.img.naturalWidth,
    margin: 0,
    name: ts.name,
    spacing: 0,
    tilecount: ts.cols * ts.rows,
    tileheight: ts.tileH,
    tilewidth: ts.tileW,
  }))
  const maxLayerId = layers.reduce((m, l) => Math.max(m, l.id), 0)
  let maxObjectId = 0
  for (const layer of layers) {
    if (layer.kind === 'object') {
      for (const obj of layer.objects) {
        maxObjectId = Math.max(maxObjectId, obj.id)
      }
    }
  }
  const tiledLayers: TiledLayer[] = layers.map((layer) => {
    if (layer.kind === 'tile') {
      const data: number[] = []
      for (let r = 0; r < sceneRows; r++) {
        for (let c = 0; c < sceneCols; c++) {
          const cell = layer.grid[r]?.[c]
          if (!cell) {
            data.push(0)
            continue
          }
          const idx = tilesets.findIndex((ts) => ts.id === cell.tilesetId)
          if (idx < 0) {
            data.push(0)
            continue
          }
          data.push(
            gidForTile(gids[idx], tilesets[idx].cols, cell.col, cell.row),
          )
        }
      }
      return {
        data,
        height: sceneRows,
        id: layer.id,
        name: layer.name,
        opacity: 1 as const,
        type: 'tilelayer' as const,
        visible: layer.visible !== false,
        width: sceneCols,
        x: 0 as const,
        y: 0 as const,
      }
    }
    const objects: TiledObject[] = []
    for (const obj of layer.objects) {
      const idx = tilesets.findIndex((ts) => ts.id === obj.tilesetId)
      if (idx < 0) continue
      objects.push({
        gid: gidForTile(gids[idx], tilesets[idx].cols, obj.tileCol, obj.tileRow),
        height: sceneTileH,
        id: obj.id,
        name: '',
        properties: propertiesToTiled(obj.properties),
        rotation: 0 as const,
        type: obj.type,
        visible: true,
        width: sceneTileW,
        x: obj.col * sceneTileW,
        y: obj.row * sceneTileH,
      })
    }
    return {
      draworder: 'topdown' as const,
      id: layer.id,
      name: layer.name,
      objects,
      opacity: 1 as const,
      type: 'objectgroup' as const,
      visible: layer.visible !== false,
      x: 0 as const,
      y: 0 as const,
    }
  })
  return {
    compressionlevel: -1 as const,
    height: sceneRows,
    infinite: false as const,
    layers: tiledLayers,
    nextlayerid: maxLayerId + 1,
    nextobjectid: maxObjectId + 1,
    orientation: 'orthogonal' as const,
    properties: [{ name: 'sceneName', type: 'string' as const, value: name }],
    renderorder: 'right-down' as const,
    tiledversion: '1.11.0',
    tileheight: sceneTileH,
    tilesets: tiledTilesets,
    tilewidth: sceneTileW,
    type: 'map' as const,
    version: '1.10',
    width: sceneCols,
  }
}

/** Parse and validate a Tiled JSON map. Throws a user-facing error for
 *  anything that is not a usable orthogonal map. */
export function parseTiledMap(text: string): TiledMap {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('That file is not a Tiled map (expected a JSON object).')
  }
  const map = data as Record<string, unknown>
  if (map.type !== 'map') {
    throw new Error('That file is not a Tiled map (its type is not "map").')
  }
  if (map.orientation !== 'orthogonal') {
    throw new Error('Only orthogonal Tiled maps are supported.')
  }
  const width = map.width
  const height = map.height
  const tilewidth = map.tilewidth
  const tileheight = map.tileheight
  if (
    !Number.isInteger(width) ||
    (width as number) < 1 ||
    (width as number) > MAX_SCENE_COLS
  ) {
    throw new Error(
      `That map's width (${String(width)}) is not between 1 and ${MAX_SCENE_COLS}.`,
    )
  }
  if (
    !Number.isInteger(height) ||
    (height as number) < 1 ||
    (height as number) > MAX_SCENE_ROWS
  ) {
    throw new Error(
      `That map's height (${String(height)}) is not between 1 and ${MAX_SCENE_ROWS}.`,
    )
  }
  if (
    !Number.isInteger(tilewidth) ||
    (tilewidth as number) < 1 ||
    (tilewidth as number) > 4096
  ) {
    throw new Error(
      `That map's tile width (${String(tilewidth)}) is not between 1 and 4096.`,
    )
  }
  if (
    !Number.isInteger(tileheight) ||
    (tileheight as number) < 1 ||
    (tileheight as number) > 4096
  ) {
    throw new Error(
      `That map's tile height (${String(tileheight)}) is not between 1 and 4096.`,
    )
  }
  if (!Array.isArray(map.layers)) {
    throw new Error('That Tiled map has no layers.')
  }
  if (!Array.isArray(map.tilesets)) {
    throw new Error('That Tiled map has no tilesets.')
  }
  for (const ts of map.tilesets as unknown[]) {
    if (!ts || typeof ts !== 'object') {
      throw new Error('That Tiled map has a tileset that is not an object.')
    }
    const t = ts as Record<string, unknown>
    const bad =
      !Number.isInteger(t.firstgid) ||
      (t.firstgid as number) < 1 ||
      typeof t.name !== 'string' ||
      !t.name ||
      typeof t.image !== 'string' ||
      !t.image ||
      !Number.isInteger(t.imagewidth) ||
      !Number.isInteger(t.imageheight) ||
      !Number.isInteger(t.tilewidth) ||
      !Number.isInteger(t.tileheight) ||
      !Number.isInteger(t.columns) ||
      (t.columns as number) < 1
    if (bad) {
      throw new Error(
        `Tileset "${String(t.name ?? '?')}" is missing a field this editor needs (firstgid, name, image, image size, tile size, columns).`,
      )
    }
  }
  for (const layer of map.layers as unknown[]) {
    if (!layer || typeof layer !== 'object') {
      throw new Error('That Tiled map has a layer that is not an object.')
    }
    const l = layer as Record<string, unknown>
    if (l.type === 'tilelayer') {
      if (
        !Array.isArray(l.data) ||
        l.data.length !== (width as number) * (height as number)
      ) {
        throw new Error(
          `Tile layer "${String(l.name ?? '?')}" does not have ${String(
            (width as number) * (height as number),
          )} tile entries.`,
        )
      }
    } else if (l.type === 'objectgroup') {
      if (!Array.isArray(l.objects)) {
        throw new Error(
          `Object layer "${String(l.name ?? '?')}" has no objects list.`,
        )
      }
    } else {
      throw new Error(
        `Layer "${String(l.name ?? '?')}" is a "${String(
          l.type ?? '?',
        )}" layer, which this editor does not support.`,
      )
    }
  }
  return data as TiledMap
}

/** The scene name stored as a map-level property, or the default. */
export function tiledMapSceneName(map: TiledMap): string {
  if (Array.isArray(map.properties)) {
    for (const p of map.properties) {
      if (
        p.name === 'sceneName' &&
        typeof p.value === 'string' &&
        p.value.trim()
      ) {
        return p.value.trim()
      }
    }
  }
  return 'Untitled Scene'
}
