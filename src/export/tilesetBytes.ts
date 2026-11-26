import type { Tileset } from '../model/types'

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Could not render the scene image.'))
          return
        }
        blob.arrayBuffer().then(
          (buf) => resolve(new Uint8Array(buf)),
          reject,
        )
      }, 'image/png')
    } else {
      try {
        const b64 = canvas.toDataURL('image/png').split(',')[1]
        const bin = atob(b64)
        const bytes = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
        resolve(bytes)
      } catch (err) {
        reject(err)
      }
    }
  })
}

/** The bytes to store for a tileset in the ZIP: prefer the original
 *  uploaded file bytes, so the ZIP holds the exact image the user added;
 *  fall back to re-encoding the loaded image. */
export function tilesetToBytes(ts: Tileset): Promise<Uint8Array> {
  if (ts.file && ts.file.arrayBuffer) {
    return ts.file
      .arrayBuffer()
      .then((buf) => new Uint8Array(buf))
  }
  const c = document.createElement('canvas')
  c.width = ts.img.naturalWidth
  c.height = ts.img.naturalHeight
  const ctx = c.getContext('2d')
  if (!ctx) return Promise.reject(new Error('Could not render the tileset image.'))
  ctx.drawImage(ts.img, 0, 0)
  return canvasToPngBytes(c)
}
