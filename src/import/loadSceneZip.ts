import JSZip from 'jszip'
import { makeEmptyGrid } from '../model/grid'
import {
  parseTiledMap,
  propertiesFromTiled,
  tileForGid,
  tiledMapSceneName,
  type TiledMap,
} from '../model/sceneData'
import type { EditorState } from '../state/editor'
import type { Layer, PlacedObject, Tileset } from '../model/types'

/** Load a Tiled map ZIP: map.json plus its tileset images. Returns the
 *  editor state the map describes. The tileset images are kept as Files
 *  so a later Export writes back the same bytes. */
export async function loadTiledZip(file: File): Promise<EditorState> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(file)
  } catch {
    throw new Error('That file is not a ZIP file.')
  }
  const jsonName = findMapJsonName(zip)
  if (!jsonName) {
    throw new Error('That ZIP has no map.json (a Tiled JSON map) in it.')
  }
  const text = await zip.file(jsonName)!.async('text')
  const map = parseTiledMap(text)
  const tilesets: Tileset[] = []
  for (let i = 0; i < map.tilesets.length; i++) {
    const t = map.tilesets[i]
    const entry = zip.file(t.image)
    if (!entry) {
      throw new Error(`Tileset image "${t.image}" is missing from the ZIP.`)
    }
    const blob = await entry.async('blob')
    const url = URL.createObjectURL(blob)
    const img = await loadImage(url)
    tilesets.push({
      id: i + 1,
      name: t.name,
      file: new File([blob], t.name, { type: blob.type || 'image/png' }),
      img,
      url,
      tileW: t.tilewidth,
      tileH: t.tileheight,
      cols: t.columns,
      rows: tilecountRows(t, img),
      size: blob.size,
    })
  }
  return buildImportedState(map, tilesets)
}

/** Prefer map.json; otherwise the first JSON file at the ZIP root (a
 *  map exported from Tiled under its own name). */
function findMapJsonName(zip: JSZip): string | null {
  if (zip.file('map.json')) return 'map.json'
  for (const name of Object.keys(zip.files)) {
    if (
      !zip.files[name].dir &&
      !name.includes('/') &&
      name.toLowerCase().endsWith('.json')
    ) {
      return name
    }
  }
  return null
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('A tileset image could not be loaded.'))
    }
    img.src = url
  })
}

/** Rows in a tileset: the map's tilecount divided by its columns, or
 *  the image's rows when the map gives no usable tilecount. */
function tilecountRows(
  t: { tilecount?: number; columns: number; tileheight: number },
  img: HTMLImageElement,
): number {
  const count = t.tilecount
  if (
    Number.isInteger(count) &&
    (count as number) > 0 &&
    (count as number) % t.columns === 0
  ) {
    return (count as number) / t.columns
  }
  return Math.max(1, Math.floor(img.naturalHeight / t.tileheight))
}

/** Rebuild editor state from a parsed Tiled map and its loaded
 *  tilesets. Gids are resolved against the map's own firstgids, so a
 *  map whose tilesets have gaps or a short tilecount still reads back.
 *  Exported for testing. */
export function buildImportedState(
  map: TiledMap,
  tilesets: Tileset[],
): EditorState {
  // The map's firstgids are authoritative for resolving its gids.
  const gids = map.tilesets.map((t) => t.firstgid)
  const cols = map.width
  const rows = map.height
  const tileW = map.tilewidth
  const tileH = map.tileheight
  const layers: Layer[] = []
  let maxLayerId = 0
  let maxObjectId = 0
  for (const l of map.layers) {
    maxLayerId = Math.max(maxLayerId, l.id)
    if (l.type === 'tilelayer') {
      const grid = makeEmptyGrid(cols, rows)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const gid = l.data[r * cols + c]
          if (!gid) continue
          const tile = tileForGid(gid, tilesets, gids)
          if (!tile) continue
          grid[r][c] = {
            tilesetId: tilesets[tile.tilesetIndex].id,
            col: tile.col,
            row: tile.row,
          }
        }
      }
      layers.push({
        id: l.id,
        name: l.name || 'Layer',
        visible: l.visible !== false,
        kind: 'tile',
        grid,
      })
    } else {
      const objects: PlacedObject[] = []
      for (const o of l.objects) {
        const col = Math.floor(o.x / tileW)
        const row = Math.floor(o.y / tileH)
        if (col < 0 || row < 0 || col >= cols || row >= rows) continue
        const tile = tileForGid(o.gid, tilesets, gids)
        if (!tile) continue
        maxObjectId = Math.max(maxObjectId, o.id)
        objects.push({
          id: o.id,
          type: typeof o.type === 'string' ? o.type : '',
          col,
          row,
          tilesetId: tilesets[tile.tilesetIndex].id,
          tileCol: tile.col,
          tileRow: tile.row,
          properties: propertiesFromTiled(o.properties),
        })
      }
      layers.push({
        id: l.id,
        name: l.name || 'Objects',
        visible: l.visible !== false,
        kind: 'object',
        objects,
      })
    }
  }
  if (layers.length === 0) {
    throw new Error('That Tiled map has no layers to open.')
  }
  const firstTileset = tilesets[0]
  return {
    tilesets,
    activeTilesetId: firstTileset ? firstTileset.id : null,
    layers,
    activeLayerId: layers[0].id,
    sceneName: tiledMapSceneName(map),
    sceneCols: cols,
    sceneRows: rows,
    sceneTileW: tileW,
    sceneTileH: tileH,
    lastTileW: firstTileset ? firstTileset.tileW : tileW,
    lastTileH: firstTileset ? firstTileset.tileH : tileH,
    selected: null,
    selectedObject: null,
    nextTilesetId: tilesets.length + 1,
    nextLayerId: maxLayerId + 1,
    nextLayerNum: maxLayerId + 1,
    nextObjectId: maxObjectId + 1,
  }
}
