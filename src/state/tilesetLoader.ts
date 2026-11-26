import type { EditorAction } from './editor'
import type { Tileset } from '../model/types'

export function looksLikeImage(file: File): boolean {
  return (
    /^image\//.test(file.type) || /\.(png|jpe?g|webp|gif)$/i.test(file.name)
  )
}

export interface LoadTilesetArgs {
  file: File
  tileW: number
  tileH: number
  /** Tile size to fall back to when tileW/tileH are not positive. */
  lastTileW: number
  lastTileH: number
  nextId: number
  dispatch: React.Dispatch<EditorAction>
}

/** Load an image file as a tileset. Silently ignores non-image files.
 *  The tileset is dispatched once the image has loaded, so its natural
 *  size is known. */
export function loadTilesetFile({
  file,
  tileW,
  tileH,
  lastTileW,
  lastTileH,
  nextId,
  dispatch,
}: LoadTilesetArgs): void {
  if (!looksLikeImage(file)) return
  const useW = tileW > 0 ? tileW : lastTileW
  const useH = tileH > 0 ? tileH : lastTileH
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.onload = () => {
    const ts: Tileset = {
      id: nextId,
      name: file.name,
      file,
      img,
      url,
      tileW: useW,
      tileH: useH,
      cols: Math.floor(img.naturalWidth / useW),
      rows: Math.floor(img.naturalHeight / useH),
      size: file.size || 0,
    }
    dispatch({ type: 'ADD_TILESET', tileset: ts })
  }
  img.onerror = () => {
    URL.revokeObjectURL(url)
  }
  img.src = url
}
