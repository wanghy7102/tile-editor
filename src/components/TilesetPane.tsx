import { useState } from 'react'
import { useEditor } from '../state/editor'
import { loadTilesetFile } from '../state/tilesetLoader'
import type { SelectedTile } from '../model/types'
import { TilesetCanvas } from './TilesetCanvas'

interface TilesetPaneProps {
  /** Tile size from the Add Tileset dialog (also used for file drops). */
  formTileW: number
  formTileH: number
  onAddTilesetClick: () => void
  onTilesetHelpClick: () => void
  onTilesetContextMenu: (x: number, y: number, tilesetId: number) => void
  onCellPointerDown: (tile: SelectedTile, e: React.PointerEvent) => void
}

/** The tileset pane — works like the Layers pane: the tab strip at
 *  the top starts with a "Tilesets" label tab, then one tab per tileset
 *  (named after its file), and the active tileset's canvas is shown
 *  below, scrollable when it is tall. */
export function TilesetPane({
  formTileW,
  formTileH,
  onAddTilesetClick,
  onTilesetHelpClick,
  onTilesetContextMenu,
  onCellPointerDown,
}: TilesetPaneProps) {
  const { state, dispatch } = useEditor()
  const [dragging, setDragging] = useState(false)

  const activeTileset =
    state.tilesets.find((ts) => ts.id === state.activeTilesetId) ?? null

  function dropFile(file: File | undefined): void {
    if (!file) return
    loadTilesetFile({
      file,
      tileW: formTileW,
      tileH: formTileH,
      lastTileW: state.lastTileW,
      lastTileH: state.lastTileH,
      nextId: state.nextTilesetId,
      dispatch,
    })
  }

  return (
    <div className="tabbed-pane">
      <div className="layer-tab-list" role="tablist" aria-label="Tilesets">
        <span className="layer-tab pane-label-tab">Tilesets</span>
        {state.tilesets.map((ts) => (
          <button
            key={ts.id}
            type="button"
            className="layer-tab"
            role="tab"
            data-tileset-id={ts.id}
            aria-selected={ts.id === state.activeTilesetId}
            aria-label={
              ts.name +
              (ts.id === state.activeTilesetId ? ' (active tileset)' : '') +
              ' — right-click for options'
            }
            title={ts.name + ' · Right-click for options'}
            onClick={() =>
              dispatch({ type: 'SET_ACTIVE_TILESET', id: ts.id })
            }
            onContextMenu={(e) => {
              e.preventDefault()
              onTilesetContextMenu(e.clientX, e.clientY, ts.id)
            }}
          >
            <span className="layer-tab-name">{ts.name}</span>
          </button>
        ))}
        <button
          id="addTilesetBtn"
          className="layer-add"
          type="button"
          aria-label="Add tileset"
          title="Add tileset"
          onClick={onAddTilesetClick}
        >
          +
        </button>
        <button
          id="tilesetHelpBtn"
          className="layer-help-btn"
          type="button"
          aria-label="Show tileset help"
          title="Help"
          aria-haspopup="dialog"
          aria-controls="tilesetHelpOverlay"
          onClick={onTilesetHelpClick}
        >
          ?
        </button>
      </div>
      <div className="tab-panel" role="tabpanel" aria-label="Active tileset">
        <div
          id="tilesetScroll"
          className={'tileset-scroll' + (dragging ? ' dragging' : '')}
          tabIndex={0}
          aria-label="Active tileset — scroll to see all of it"
          onDragEnter={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            setDragging(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            dropFile(e.dataTransfer?.files?.[0])
          }}
        >
          {activeTileset && (
            <div className="tileset-view">
              <div className="canvas-shell">
                <TilesetCanvas
                  tileset={activeTileset}
                  onCellPointerDown={onCellPointerDown}
                />
              </div>
            </div>
          )}
          {state.tilesets.length === 0 && (
            <div id="tilesetEmpty" className="tileset-empty">
              <strong>No tilesets yet</strong>
              Click + above and choose an image. The tileset appears here,
              under a tab named after its file.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
