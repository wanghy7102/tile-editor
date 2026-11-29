import type { Layer, SceneJson, Tileset } from './types'

export interface SceneDataInput {
  name: string
  tilesets: Tileset[]
  layers: Layer[]
  sceneTileW: number
  sceneTileH: number
  sceneCols: number
  sceneRows: number
}

/** Build the scene.json payload for export. `zipNames` are the
 *  tilesets/ entry names, in the same order as `tilesets`. */
export function buildSceneData(
  {
    name,
    tilesets,
    layers,
    sceneTileW,
    sceneTileH,
    sceneCols,
    sceneRows,
  }: SceneDataInput,
  zipNames: string[] | null,
): SceneJson {
  return {
    format: 'tile-editor-scene',
    version: 1,
    exportedAt: new Date().toISOString(),
    name,
    grid: {
      columns: sceneCols,
      rows: sceneRows,
      tileWidth: sceneTileW,
      tileHeight: sceneTileH,
    },
    tilesets: tilesets.map((ts, i) => ({
      index: i,
      name: ts.name,
      file: zipNames ? zipNames[i] : ts.name,
      tileWidth: ts.tileW,
      tileHeight: ts.tileH,
      columns: ts.cols,
      rows: ts.rows,
      imageWidth: ts.img.naturalWidth,
      imageHeight: ts.img.naturalHeight,
    })),
    // Each layer's tiles are rows of cells; a cell is null (empty) or
    // {tileset: <tileset index>, col, row} — the cell's position in its tileset.
    layers: layers.map((layer) => ({
      name: layer.name,
      visible: layer.visible !== false,
      tiles: layer.grid.map((row) =>
        row.map((cell) => {
          if (!cell) return null
          const idx = tilesets.findIndex((ts) => ts.id === cell.tilesetId)
          if (idx < 0) return null
          return { tileset: idx, col: cell.col, row: cell.row }
        }),
      ),
    })),
  }
}
