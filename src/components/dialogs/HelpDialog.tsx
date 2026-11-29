import type { ReactNode } from 'react'

interface HelpDialogProps {
  overlayId: string
  titleId: string
  title: string
  onClose: () => void
  children: ReactNode
}

/** Generic help pop-up (the ? button in a pane). */
export function HelpDialog({
  overlayId,
  titleId,
  title,
  onClose,
  children,
}: HelpDialogProps) {
  return (
    <div
      id={overlayId}
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId}>{title}</h2>
        <div className="help-body">{children}</div>
        <div className="modal-actions">
          <button className="btn" type="button" autoFocus onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export function LayerHelpBody() {
  return (
    <>
      <p>
        <strong>This is your scene.</strong> Drop tiles here to place them on
        the active layer. Once a tile is selected you can also click or drag
        on the scene to paint more. Right-click the scene for Clear or
        Properties.
      </p>
      <p>
        Click a layer tab to make it active, click <strong>+</strong> to add a
        layer — a tile layer or an object layer — double-click a tab to rename
        it, or right-click a tab to rename or remove it.
      </p>
      <p>
        Click the <strong>eye icon</strong> on a layer tab to hide or show
        that layer. Hidden layers stay in the scene and in exports — they just
        aren&apos;t drawn on the canvas.
      </p>
      <p>
        <strong>Object layers</strong> (marked with a dot) hold interactive
        things — doors, chests, keys — instead of tiles. Drag a tile onto an
        object layer to place an object with that tile&apos;s picture, then
        click the object to set its type and attributes. Objects are exported
        in the Tiled JSON map, ready for Phaser.
      </p>
    </>
  )
}

export function TilesetHelpBody() {
  return (
    <>
      <p>
        <strong>These are your tilesets.</strong> Click <strong>+</strong> to
        add one: choose an image file and set the width and height of each
        tile in it. Each tileset gets its own tab, named after the file you
        uploaded.
      </p>
      <p>
        Click a tileset tab to make it active and see its tiles. Drag any cell
        from the active tileset onto the scene, or click a cell to select it
        and then click the scene to paint.
      </p>
      <p>
        Right-click a tileset tab and choose <strong>Remove</strong> to delete
        that tileset. Tiles already placed from it are cleared from the scene,
        on every layer.
      </p>
    </>
  )
}
