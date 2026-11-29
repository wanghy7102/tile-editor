import JSZip from 'jszip'
import { MAX_SCENE_COLS, MAX_SCENE_ROWS } from '../model/constants'
import type { EditorState } from '../state/editor'
import type { SceneJson, Tileset } from '../model/types'

const MAX_TILE_SIZE = 4096

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isWhole(n: unknown): n is number {
  return typeof n === 'number' && Number.isInteger(n)
}

function fail(message: string): never {
  throw new Error(message)
}

/** Parse and validate scene.json text. Throws a plain Error with a
 *  message fit to show the user. Pure — no DOM, no ZIP. */
export function parseSceneJson(text: string): SceneJson {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    fail('scene.json is not valid JSON.')
  }
  if (!isRecord(raw)) fail('scene.json is not a Tile Editor scene.')
  if (raw.format !== 'tile-editor-scene') {
    fail('scene.json is not a Tile Editor scene (wrong format).')
  }
  if (raw.version !== 1) {
    fail(
      typeof raw.version === 'number'
        ? `This scene was saved as version ${raw.version}; this editor opens version 1.`
        : 'scene.json has no version — it is not a Tile Editor scene.',
    )
  }
  const grid = raw.grid
  if (!isRecord(grid)) fail('scene.json has no grid.')
  const cols = grid.columns
  const rows = grid.rows
  const tileW = grid.tileWidth
  const tileH = grid.tileHeight
  if (!isWhole(cols) || cols < 1 || cols > MAX_SCENE_COLS) {
    fail(
      `The scene is ${String(cols)} columns wide — the biggest scene is ${MAX_SCENE_COLS}.`,
    )
  }
  if (!isWhole(rows) || rows < 1 || rows > MAX_SCENE_ROWS) {
    fail(
      `The scene is ${String(rows)} rows tall — the biggest scene is ${MAX_SCENE_ROWS}.`,
    )
  }
  if (!isWhole(tileW) || tileW < 1 || tileW > MAX_TILE_SIZE) {
    fail('The scene\u2019s tile width is not a whole number between 1 and 4096.')
  }
  if (!isWhole(tileH) || tileH < 1 || tileH > MAX_TILE_SIZE) {
    fail('The scene\u2019s tile height is not a whole number between 1 and 4096.')
  }
  const name =
    typeof raw.name === 'string' && raw.name.trim() !== ''
      ? raw.name.trim()
      : 'Untitled Scene'
  if (!Array.isArray(raw.tilesets)) fail('scene.json has no tilesets list.')
  const tilesets: SceneJson['tilesets'] = raw.tilesets.map((entry, i) => {
    if (!isRecord(entry)) fail(`Tileset ${i + 1} is not valid.`)
    const tName =
      typeof entry.name === 'string' && entry.name.trim() !== ''
        ? entry.name.trim()
        : `Tileset ${i + 1}`
    const file =
      typeof entry.file === 'string' && entry.file !== ''
        ? entry.file
        : fail(`Tileset \u201C${tName}\u201D has no image file listed.`)
    const tw = entry.tileWidth
    const th = entry.tileHeight
    const tc = entry.columns
    const tr = entry.rows
    const iw = entry.imageWidth
    const ih = entry.imageHeight
    if (!isWhole(tw) || tw < 1 || tw > MAX_TILE_SIZE) {
      fail(`Tileset \u201C${tName}\u201D has a bad tile width.`)
    }
    if (!isWhole(th) || th < 1 || th > MAX_TILE_SIZE) {
      fail(`Tileset \u201C${tName}\u201D has a bad tile height.`)
    }
    if (!isWhole(tc) || tc < 1) {
      fail(`Tileset \u201C${tName}\u201D has a bad column count.`)
    }
    if (!isWhole(tr) || tr < 1) {
      fail(`Tileset \u201C${tName}\u201D has a bad row count.`)
    }
    if (!isWhole(iw) || iw < 1 || !isWhole(ih) || ih < 1) {
      fail(`Tileset \u201C${tName}\u201D has a bad image size.`)
    }
    return {
      index: i,
      name: tName,
      file,
      tileWidth: tw,
      tileHeight: th,
      columns: tc,
      rows: tr,
      imageWidth: iw,
      imageHeight: ih,
    }
  })
  if (!Array.isArray(raw.layers) || raw.layers.length < 1) {
    fail('scene.json has no layers.')
  }
  const layers: SceneJson['layers'] = raw.layers.map((entry, i) => {
    if (!isRecord(entry)) fail(`Layer ${i + 1} is not valid.`)
    const lName =
      typeof entry.name === 'string' && entry.name.trim() !== ''
        ? entry.name.trim()
        : `Layer ${i + 1}`
    const visible = entry.visible !== false
    if (!Array.isArray(entry.tiles) || entry.tiles.length !== rows) {
      fail(`Layer \u201C${lName}\u201D is the wrong size (expected ${rows} rows).`)
    }
    const tiles = entry.tiles.map((row, r) => {
      if (!Array.isArray(row) || row.length !== cols) {
        fail(
          `Layer \u201C${lName}\u201D is the wrong size (row ${r + 1} should have ${cols} cells).`,
        )
      }
      return row.map((cell) => {
        if (cell === null) return null
        if (!isRecord(cell)) {
          fail(`Layer \u201C${lName}\u201D has a tile that is not valid.`)
        }
        const ts = cell.tileset
        const cc = cell.col
        const rr = cell.row
        if (!isWhole(ts) || ts < 0 || ts >= tilesets.length) {
          fail(
            `A tile in layer \u201C${lName}\u201D points at tileset ${String(ts)}, but the scene only has ${tilesets.length} tileset${tilesets.length === 1 ? '' : 's'}.`,
          )
        }
        const t = tilesets[ts]
        if (!isWhole(cc) || cc < 0 || cc >= t.columns) {
          fail(
            `A tile in layer \u201C${lName}\u201D points outside tileset \u201C${t.name}\u201D (column ${String(cc)}).`,
          )
        }
        if (!isWhole(rr) || rr < 0 || rr >= t.rows) {
          fail(
            `A tile in layer \u201C${lName}\u201D points outside tileset \u201C${t.name}\u201D (row ${String(rr)}).`,
          )
        }
        return { tileset: ts, col: cc, row: rr }
      })
    })
    return { name: lName, visible, tiles }
  })
  return {
    format: 'tile-editor-scene',
    version: 1,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    name,
    grid: { columns: cols, rows, tileWidth: tileW, tileHeight: tileH },
    tilesets,
    layers,
  }
}

/** Build the editor state for a validated scene.json and its loaded
 *  tilesets (ids 1..N, in file order). Pure. Throws if a tile points
 *  outside a loaded tileset — the image may differ from the size the
 *  scene.json recorded. */
export function buildImportedState(
  json: SceneJson,
  tilesets: Tileset[],
): EditorState {
  const idByIndex = new Map(tilesets.map((ts, i) => [i, ts.id]))
  const layers = json.layers.map((layer, i) => ({
    id: i + 1,
    name: layer.name,
    visible: layer.visible !== false,
    grid: layer.tiles.map((row) =>
      row.map((cell) => {
        if (!cell) return null
        const id = idByIndex.get(cell.tileset)
        if (id === undefined) {
          fail(
            `A tile in layer \u201C${layer.name}\u201D points at a missing tileset.`,
          )
        }
        const ts = tilesets[cell.tileset]
        if (!ts) {
          fail(
            `A tile in layer \u201C${layer.name}\u201D points at a missing tileset.`,
          )
        }
        if (cell.col >= ts.cols || cell.row >= ts.rows) {
          fail(
            `A tile in layer \u201C${layer.name}\u201D points outside tileset \u201C${ts.name}\u201D — the image is ${ts.cols} by ${ts.rows} tiles, but the scene asks for column ${cell.col}, row ${cell.row}.`,
          )
        }
        return { tilesetId: id, col: cell.col, row: cell.row }
      }),
    ),
  }))
  const first = tilesets[0]
  return {
    tilesets,
    activeTilesetId: first ? first.id : null,
    layers,
    activeLayerId: layers[0].id,
    sceneName: json.name,
    sceneCols: json.grid.columns,
    sceneRows: json.grid.rows,
    sceneTileW: json.grid.tileWidth,
    sceneTileH: json.grid.tileHeight,
    lastTileW: first ? first.tileW : json.grid.tileWidth,
    lastTileH: first ? first.tileH : json.grid.tileHeight,
    selected: null,
    nextTilesetId: tilesets.length + 1,
    nextLayerId: layers.length + 1,
    nextLayerNum: layers.length + 1,
  }
}

async function loadTilesetImage(
  blob: Blob,
): Promise<{ img: HTMLImageElement; url: string }> {
  const url = URL.createObjectURL(blob)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image()
      im.onload = () => resolve(im)
      im.onerror = () => reject(new Error('image failed to load'))
      im.src = url
    })
    return { img, url }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

/** Open a scene ZIP (scene.json plus its tileset images, as Export
 *  writes it) and build the editor state for it. Throws a plain Error
 *  with a message fit to show the user. */
export async function loadSceneZip(file: File): Promise<EditorState> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(file)
  } catch {
    fail(
      'That file is not a ZIP. Import needs a scene ZIP — the file Export downloads.',
    )
  }
  const jsonFile = zip.file('scene.json')
  if (!jsonFile) {
    fail(
      'This ZIP has no scene.json in it. Import needs a scene ZIP — the file Export downloads.',
    )
  }
  const text = await jsonFile.async('text')
  const json = parseSceneJson(text)
  const tilesets: Tileset[] = []
  for (let i = 0; i < json.tilesets.length; i++) {
    const entry = json.tilesets[i]
    const blobFile = zip.file(entry.file)
    if (!blobFile) {
      fail(`Tileset image \u201C${entry.file}\u201D is missing from the ZIP.`)
    }
    const blob = await blobFile.async('blob')
    let img: HTMLImageElement
    let url: string
    try {
      ;({ img, url } = await loadTilesetImage(blob))
    } catch {
      fail(`Tileset image \u201C${entry.file}\u201D could not be loaded as an image.`)
    }
    const cols = Math.floor(img.naturalWidth / entry.tileWidth)
    const rows = Math.floor(img.naturalHeight / entry.tileHeight)
    if (cols < 1 || rows < 1) {
      fail(
        `Tileset image \u201C${entry.file}\u201D is smaller than one ${entry.tileWidth} by ${entry.tileHeight} tile.`,
      )
    }
    tilesets.push({
      id: i + 1,
      name: entry.name,
      // Keep the original bytes as a File, so a later Export writes
      // back the exact image that came in.
      file: new File([blob], entry.name, {
        type: blob.type || 'image/png',
      }),
      img,
      url,
      tileW: entry.tileWidth,
      tileH: entry.tileHeight,
      cols,
      rows,
      size: blob.size,
    })
  }
  return buildImportedState(json, tilesets)
}
