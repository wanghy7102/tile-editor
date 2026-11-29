import JSZip from 'jszip'
import { tilesetZipNames } from '../model/grid'
import { buildTiledMap } from '../model/sceneData'
import type { EditorState } from '../state/editor'
import { tilesetToBytes } from './tilesetBytes'

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 4000)
}

/** Build and download map.zip: map.json (a Tiled JSON map — tile layers
 *  as gid arrays, object layers as object groups) plus the original
 *  tileset image files under tilesets/. Phaser loads map.json with
 *  load.tilemapTiledJSON. No scene.png is included — the JSON plus the
 *  tileset images are the map. */
export async function exportTiledZip(state: EditorState): Promise<void> {
  const zip = new JSZip()
  const zipNames = tilesetZipNames(state.tilesets)
  const json = buildTiledMap(
    {
      name: state.sceneName,
      tilesets: state.tilesets,
      layers: state.layers,
      sceneTileW: state.sceneTileW,
      sceneTileH: state.sceneTileH,
      sceneCols: state.sceneCols,
      sceneRows: state.sceneRows,
    },
    zipNames,
  )
  zip.file('map.json', JSON.stringify(json, null, 2))
  const bytes = await Promise.all(
    state.tilesets.map((ts) => tilesetToBytes(ts)),
  )
  zipNames.forEach((name, i) => {
    zip.file(name, bytes[i])
  })
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
  downloadBlob(blob, 'map.zip')
}
