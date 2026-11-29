import JSZip from 'jszip'
import { tilesetZipNames } from '../model/grid'
import { buildSceneData } from '../model/sceneData'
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

/** Build and download scene.zip: scene.json plus the original tileset
 *  image files under tilesets/. No scene.png is included — the JSON plus
 *  the tileset images are the map. */
export async function exportSceneZip(state: EditorState): Promise<void> {
  const zip = new JSZip()
  const zipNames = tilesetZipNames(state.tilesets)
  const json = buildSceneData(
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
  zip.file('scene.json', JSON.stringify(json, null, 2))
  const bytes = await Promise.all(
    state.tilesets.map((ts) => tilesetToBytes(ts)),
  )
  zipNames.forEach((name, i) => {
    zip.file(name, bytes[i])
  })
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
  downloadBlob(blob, 'scene.zip')
}
