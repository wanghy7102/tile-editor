import { useEffect, useRef, useState } from 'react'
import { sceneCellAt } from './canvas/drawing'
import { findTileset, sceneHasContent } from './model/grid'
import type { SelectedTile, TilePos } from './model/types'
import { EditorProvider, useEditor, type EditorState } from './state/editor'
import { loadTilesetFile } from './state/tilesetLoader'
import { loadTiledZip } from './import/loadSceneZip'
import { TopBar } from './components/TopBar'
import { LayersPane } from './components/LayersPane'
import { TilesetPane } from './components/TilesetPane'
import { ContextMenu, type ContextMenuItem } from './components/ContextMenu'
import { DragGhost } from './components/DragGhost'
import { AddTilesetDialog } from './components/dialogs/AddTilesetDialog'
import { PropertiesDialog } from './components/dialogs/PropertiesDialog'
import { ObjectDialog } from './components/dialogs/ObjectDialog'
import {
  HelpDialog,
  LayerHelpBody,
  TilesetHelpBody,
} from './components/dialogs/HelpDialog'
import { ConfirmDialog } from './components/dialogs/ConfirmDialog'
import { TilePickerDialog } from './components/dialogs/TilePickerDialog'
import { ExportDialog } from './components/dialogs/ExportDialog'
import {
  NewSceneDialog,
  type NewSceneParams,
} from './components/dialogs/NewSceneDialog'

type DialogState =
  | { kind: 'addTileset' }
  | { kind: 'tilePicker'; tilesetId: number }
  | { kind: 'newScene' }
  | { kind: 'properties'; cell: TilePos | null }
  | { kind: 'objectProperties'; layerId: number; objectId: number }
  | { kind: 'layerHelp' }
  | { kind: 'tilesetHelp' }
  | { kind: 'removeLayer'; layerId: number }
  | { kind: 'removeTileset'; tilesetId: number }
  | { kind: 'confirmNewScene'; params: NewSceneParams }
  | { kind: 'confirmImport'; imported: EditorState }
  | { kind: 'importError'; message: string }
  | { kind: 'export' }
  | null

type ContextMenuState =
  | { kind: 'scene'; x: number; y: number; cell: TilePos | null }
  | { kind: 'addLayer'; x: number; y: number }
  | { kind: 'layer'; x: number; y: number; layerId: number }
  | { kind: 'tileset'; x: number; y: number; tilesetId: number }
  | null

function focusById(id: string): void {
  document.getElementById(id)?.focus()
}

function Editor() {
  const { state, dispatch } = useEditor()
  const [appMenuOpen, setAppMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<DialogState>(null)
  const [hasScene, setHasScene] = useState(false)
  const [railTab, setRailTab] = useState<'layers' | 'tilesets'>('layers')
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null)
  const [editingLayerId, setEditingLayerId] = useState<number | null>(null)
  const [formTileW, setFormTileW] = useState(32)
  const [formTileH, setFormTileH] = useState(32)
  const [dragTile, setDragTile] = useState<SelectedTile | null>(null)
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(
    null,
  )
  const [hoverScene, setHoverScene] = useState<TilePos | null>(null)
  const sceneCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const importFileRef = useRef<HTMLInputElement>(null)

  function hideMenus(): void {
    setContextMenu(null)
  }

  /** Close the open dialog, returning focus where the original put it. */
  function closeDialog(): void {
    if (dialog?.kind === 'tilePicker') {
      setDialog(null)
      focusById('sceneCanvas')
    } else if (
      dialog?.kind === 'properties' ||
      dialog?.kind === 'objectProperties' ||
      dialog?.kind === 'removeLayer'
    ) {
      setDialog(null)
      focusById('sceneCanvas')
    } else if (dialog?.kind === 'layerHelp') {
      setDialog(null)
      focusById('layerHelpBtn')
    } else if (dialog?.kind === 'tilesetHelp') {
      setDialog(null)
      focusById('tilesetHelpBtn')
    } else if (dialog?.kind === 'removeTileset') {
      setDialog(null)
      focusById('addTilesetBtn')
    } else if (dialog?.kind === 'export') {
      setDialog(null)
      focusById('menuBtn')
    } else if (dialog?.kind === 'addTileset') {
      setDialog(null)
      focusById('addTilesetBtn')
    } else if (
      dialog?.kind === 'newScene' ||
      dialog?.kind === 'confirmNewScene' ||
      dialog?.kind === 'confirmImport' ||
      dialog?.kind === 'importError'
    ) {
      setDialog(null)
      focusById('menuBtn')
    } else {
      setDialog(null)
    }
  }

  function openExport(): void {
    setAppMenuOpen(false)
    setDialog({ kind: 'export' })
  }

  function openNewScene(): void {
    setAppMenuOpen(false)
    setDialog({ kind: 'newScene' })
  }

  function openImport(): void {
    setAppMenuOpen(false)
    importFileRef.current?.click()
  }

  /** Replace the editor with the imported scene, freeing the old
   *  tilesets' image URLs first. */
  function applyImportedScene(imported: EditorState): void {
    state.tilesets.forEach((ts) => {
      if (ts.url) URL.revokeObjectURL(ts.url)
    })
    dispatch({ type: 'IMPORT_SCENE', state: imported })
    setFormTileW(imported.sceneTileW)
    setFormTileH(imported.sceneTileH)
    setHasScene(true)
    setDialog(null)
    focusById('sceneCanvas')
  }

  /** A scene ZIP was picked: read it, then ask before it replaces the
   *  current scene when that scene has work in it. */
  function onImportFilePicked(e: React.ChangeEvent<HTMLInputElement>): void {
    const file = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!file) return
    loadTiledZip(file)
      .then((imported) => {
        if (state.tilesets.length > 0 || sceneHasContent(state.layers)) {
          setDialog({ kind: 'confirmImport', imported })
        } else {
          applyImportedScene(imported)
        }
      })
      .catch((err: unknown) => {
        setDialog({
          kind: 'importError',
          message:
            err instanceof Error
              ? err.message
              : 'That file could not be opened as a scene.',
        })
      })
  }

  function createNewScene(params: NewSceneParams): void {
    dispatch({
      type: 'NEW_SCENE',
      name: params.name,
      tileW: params.tileW,
      tileH: params.tileH,
      cols: params.cols,
      rows: params.rows,
    })
    setFormTileW(params.tileW)
    setFormTileH(params.tileH)
    setHasScene(true)
    setDialog(null)
    focusById('sceneCanvas')
  }

  /** Create the scene, asking first when the current one has work in it:
   *  a new scene discards its tilesets and every tile placed on it. */
  function handleNewSceneCreate(params: NewSceneParams): void {
    if (state.tilesets.length > 0 || sceneHasContent(state.layers)) {
      setDialog({ kind: 'confirmNewScene', params })
      return
    }
    createNewScene(params)
  }

  function beginRenameLayer(id: number): void {
    if (state.activeLayerId !== id) {
      dispatch({ type: 'SET_ACTIVE_LAYER', id })
    }
    setEditingLayerId(id)
  }

  function endDrag(): void {
    setDragTile(null)
    setGhostPos(null)
    setHoverScene(null)
  }

  /* Drag a tileset cell to the scene: the ghost follows the pointer,
   *  the scene cell under it highlights, and releasing drops the tile. */
  useEffect(() => {
    if (!dragTile) return
    const onMove = (e: PointerEvent) => {
      setGhostPos({ x: e.clientX, y: e.clientY })
      const canvas = sceneCanvasRef.current
      setHoverScene(
        canvas
          ? sceneCellAt(
          canvas,
          e,
          state.sceneTileW,
          state.sceneTileH,
          state.sceneCols,
          state.sceneRows,
        )
          : null,
      )
    }
    const onUp = (e: PointerEvent) => {
      const canvas = sceneCanvasRef.current
      const cell = canvas
        ? sceneCellAt(
          canvas,
          e,
          state.sceneTileW,
          state.sceneTileH,
          state.sceneCols,
          state.sceneRows,
        )
        : null
      const tile = dragTile
      endDrag()
      if (cell) {
        const layer = state.layers.find(
          (l) => l.id === state.activeLayerId,
        )
        if (layer?.kind === 'object') {
          dispatch({
            type: 'PLACE_OBJECT',
            col: cell.col,
            row: cell.row,
            tile,
          })
        } else {
          dispatch({
            type: 'PLACE_TILE',
            col: cell.col,
            row: cell.row,
            tile,
          })
        }
      }
    }
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', onUp)
    return () => {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerup', onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragTile, state.layers, state.activeLayerId, state.sceneTileW, state.sceneTileH, state.sceneCols, state.sceneRows])

  /* Clicking outside a menu closes it (except a click on the scene canvas
   *  while the scene menu is open — the canvas hides it itself). */
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement
      if (contextMenu) {
        const isSceneMenu = contextMenu.kind === 'scene'
        if (
          !target.closest('.context-menu') &&
          !(isSceneMenu && target.id === 'sceneCanvas')
        ) {
          setContextMenu(null)
        }
      }
      if (appMenuOpen) {
        if (!target.closest('.app-menu') && !target.closest('#menuBtn')) {
          setAppMenuOpen(false)
        }
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [contextMenu, appMenuOpen])

  /* Escape closes dialogs and menus; Ctrl+E opens Export. */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (dialog) closeDialog()
        setContextMenu(null)
        setAppMenuOpen(false)
        return
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === 'e' || e.key === 'E') &&
        editingLayerId == null
      ) {
        if (dialog == null && hasScene) {
          e.preventDefault()
          openExport()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog, editingLayerId, hasScene])

  /* Menus hide when the window moves under them. */
  useEffect(() => {
    const hide = () => {
      setContextMenu(null)
      setAppMenuOpen(false)
    }
    window.addEventListener('resize', hide)
    window.addEventListener('scroll', hide, true)
    return () => {
      window.removeEventListener('resize', hide)
      window.removeEventListener('scroll', hide, true)
    }
  }, [])

  function handleAddTileset(file: File, tileW: number, tileH: number): void {
    loadTilesetFile({
      file,
      tileW,
      tileH,
      lastTileW: state.lastTileW,
      lastTileH: state.lastTileH,
      nextId: state.nextTilesetId,
      dispatch,
    })
  }

  function handleTilesetCellPointerDown(
    tile: SelectedTile,
    e: React.PointerEvent,
  ): void {
    dispatch({ type: 'SELECT_TILE', tile })
    setDragTile(tile)
    setGhostPos({ x: e.clientX, y: e.clientY })
  }

  function confirmRemoveTileset(id: number): void {
    const ts = findTileset(state.tilesets, id)
    if (ts?.url) URL.revokeObjectURL(ts.url)
    if (dragTile && dragTile.tilesetId === id) endDrag()
    dispatch({ type: 'REMOVE_TILESET', id })
    closeDialog()
  }

  /* Context menu items for whichever menu is open. */
  let menuId = ''
  let menuItems: ContextMenuItem[] = []
  let menuLabel = ''
  if (contextMenu?.kind === 'scene') {
    menuId = 'sceneContextMenu'
    menuLabel = 'Scene options'
    const cell = contextMenu.cell
    menuItems = [
      {
        label: 'Clear',
        danger: true,
        disabled: !sceneHasContent(state.layers),
        onClick: () => {
          dispatch({ type: 'CLEAR_SCENE' })
          setContextMenu(null)
          focusById('sceneCanvas')
        },
      },
      {
        label: 'Properties',
        onClick: () => {
          setContextMenu(null)
          setDialog({ kind: 'properties', cell })
        },
      },
    ]
  } else if (contextMenu?.kind === 'layer') {
    menuId = 'layerContextMenu'
    menuLabel = 'Layer options'
    const layerId = contextMenu.layerId
    menuItems = [
      {
        label: 'Rename',
        onClick: () => {
          setContextMenu(null)
          beginRenameLayer(layerId)
        },
      },
      {
        label: 'Remove',
        danger: true,
        disabled: state.layers.length <= 1,
        onClick: () => {
          setContextMenu(null)
          setDialog({ kind: 'removeLayer', layerId })
        },
      },
    ]
  } else if (contextMenu?.kind === 'tileset') {
    menuId = 'tilesetContextMenu'
    menuLabel = 'Tileset options'
    const tilesetId = contextMenu.tilesetId
    menuItems = [
      {
        label: 'Remove',
        danger: true,
        onClick: () => {
          setContextMenu(null)
          setDialog({ kind: 'removeTileset', tilesetId })
        },
      },
    ]
  } else if (contextMenu?.kind === 'addLayer') {
    menuId = 'addLayerMenu'
    menuLabel = 'Add layer'
    menuItems = [
      {
        label: 'Tile layer',
        onClick: () => {
          dispatch({ type: 'ADD_LAYER', kind: 'tile' })
          setContextMenu(null)
          focusById('sceneCanvas')
        },
      },
      {
        label: 'Object layer',
        onClick: () => {
          dispatch({ type: 'ADD_LAYER', kind: 'object' })
          setContextMenu(null)
          focusById('sceneCanvas')
        },
      },
    ]
  }

  const removeLayer =
    dialog?.kind === 'removeLayer'
      ? state.layers.find((layer) => layer.id === dialog.layerId)
      : undefined
  const removeTileset =
    dialog?.kind === 'removeTileset'
      ? findTileset(state.tilesets, dialog.tilesetId)
      : undefined

  /* First visit: only the New Scene pop-up — the rest of the page
   *  stays hidden until the user creates a scene. */
  if (!hasScene) {
    return (
      <div className="wrap">
        <NewSceneDialog
          isFirstScene
          onCreate={handleNewSceneCreate}
          onClose={() => {}}
        />
      </div>
    )
  }

  return (
    <div className="wrap">
      <TopBar
        menuOpen={appMenuOpen}
        onToggleMenu={() => setAppMenuOpen((open) => !open)}
        onNewSceneClick={openNewScene}
        onImportClick={openImport}
        onExportClick={openExport}
      />
      <input
        ref={importFileRef}
        type="file"
        accept=".zip,application/zip"
        style={{ display: 'none' }}
        tabIndex={-1}
        onChange={onImportFilePicked}
      />
      <main className="workspace">
        <nav className="tab-rail" role="tablist" aria-orientation="vertical" aria-label="Panes">
          <button
            type="button"
            role="tab"
            id="railLayers"
            title="Layers"
            className="rail-tab"
            aria-selected={railTab === 'layers'}
            onClick={() => setRailTab('layers')}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d="M12 3 3 8l9 5 9-5z" />
              <path d="m3 12 9 5 9-5" />
              <path d="m3 16 9 5 9-5" />
            </svg>
            <span>Layers</span>
          </button>
          <button
            type="button"
            role="tab"
            id="railTilesets"
            title="Tilesets"
            className="rail-tab"
            aria-selected={railTab === 'tilesets'}
            onClick={() => setRailTab('tilesets')}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="8" height="8" />
              <rect x="13" y="3" width="8" height="8" />
              <rect x="3" y="13" width="8" height="8" />
              <rect x="13" y="13" width="8" height="8" />
            </svg>
            <span>Tilesets</span>
          </button>
        </nav>
        <section className="scene-panel" aria-label="Layers" hidden={railTab !== 'layers'}>
          <LayersPane
            editingLayerId={editingLayerId}
            onEditingLayerChange={setEditingLayerId}
            onRenameStart={beginRenameLayer}
            hoverCell={hoverScene}
            sceneCanvasRef={sceneCanvasRef}
            onHideMenus={hideMenus}
            onSceneContextMenu={(x, y, cell) =>
              setContextMenu({ kind: 'scene', x, y, cell })
            }
            onLayerContextMenu={(x, y, layerId) =>
              setContextMenu({ kind: 'layer', x, y, layerId })
            }
            onLayerHelpClick={() => setDialog({ kind: 'layerHelp' })}
            onAddLayerClick={(x, y) =>
              setContextMenu({ kind: 'addLayer', x, y })
            }
            onObjectClick={(layerId, objectId) =>
              setDialog({ kind: 'objectProperties', layerId, objectId })
            }
            onRemoveLayerClick={(layerId) =>
              setDialog({ kind: 'removeLayer', layerId })
            }
            onPickTileset={(tilesetId) =>
              setDialog({ kind: 'tilePicker', tilesetId })
            }
          />
        </section>

        <aside className="side-panel" aria-label="Tilesets" hidden={railTab !== 'tilesets'}>
          <TilesetPane
            formTileW={formTileW}
            formTileH={formTileH}
            onAddTilesetClick={() => setDialog({ kind: 'addTileset' })}
            onTilesetHelpClick={() => setDialog({ kind: 'tilesetHelp' })}
            onTilesetContextMenu={(x, y, tilesetId) =>
              setContextMenu({ kind: 'tileset', x, y, tilesetId })
            }
            onCellPointerDown={handleTilesetCellPointerDown}
          />
        </aside>
      </main>

      {dragTile && ghostPos && (
        <DragGhost tile={dragTile} x={ghostPos.x} y={ghostPos.y} />
      )}

      {contextMenu && (
        <ContextMenu
          id={menuId}
          x={contextMenu.x}
          y={contextMenu.y}
          label={menuLabel}
          items={menuItems}
        />
      )}

      {dialog?.kind === 'newScene' && (
        <NewSceneDialog
          onCreate={handleNewSceneCreate}
          onClose={closeDialog}
        />
      )}

      {dialog?.kind === 'confirmNewScene' && (
        <ConfirmDialog
          overlayId="confirmNewSceneOverlay"
          titleId="confirmNewSceneTitle"
          descId="confirmNewSceneDesc"
          title="Start a new scene?"
          description="This will discard the current scene — its tilesets and all tiles and objects placed on every layer. This cannot be undone."
          confirmLabel="Start new scene"
          cancelBtnId="confirmNewSceneCancelBtn"
          confirmBtnId="confirmNewSceneConfirmBtn"
          onConfirm={() => createNewScene(dialog.params)}
          onCancel={closeDialog}
        />
      )}

      {dialog?.kind === 'confirmImport' && (
        <ConfirmDialog
          overlayId="confirmImportOverlay"
          titleId="confirmImportTitle"
          descId="confirmImportDesc"
          title="Open this scene?"
          description={`Open \u201C${dialog.imported.sceneName}\u201D? This will discard the current scene — its tilesets and all tiles and objects placed on every layer. This cannot be undone.`}
          confirmLabel="Open scene"
          cancelBtnId="confirmImportCancelBtn"
          confirmBtnId="confirmImportConfirmBtn"
          onConfirm={() => applyImportedScene(dialog.imported)}
          onCancel={closeDialog}
        />
      )}

      {dialog?.kind === 'importError' && (
        <HelpDialog
          overlayId="importErrorOverlay"
          titleId="importErrorTitle"
          title="Couldn't open that scene"
          onClose={closeDialog}
        >
          <p>{dialog.message}</p>
          <p>
            Import needs a map ZIP — the file this editor&apos;s Export
            downloads (map.json, a Tiled JSON map, plus its tileset images).
          </p>
        </HelpDialog>
      )}

      {dialog?.kind === 'addTileset' && (
        <AddTilesetDialog
          tileW={formTileW}
          tileH={formTileH}
          onTileSizeChange={(w, h) => {
            setFormTileW(w)
            setFormTileH(h)
          }}
          onAdd={handleAddTileset}
          onClose={closeDialog}
        />
      )}

      {dialog?.kind === 'properties' && (
        <PropertiesDialog cell={dialog.cell} onClose={closeDialog} />
      )}

      {dialog?.kind === 'objectProperties' && (
        <ObjectDialog
          key={`${dialog.layerId}:${dialog.objectId}`}
          layerId={dialog.layerId}
          objectId={dialog.objectId}
          onClose={closeDialog}
        />
      )}

      {dialog?.kind === 'layerHelp' && (
        <HelpDialog
          overlayId="layerHelpOverlay"
          titleId="layerHelpTitle"
          title="Layer help"
          onClose={closeDialog}
        >
          <LayerHelpBody />
        </HelpDialog>
      )}

      {dialog?.kind === 'tilePicker' &&
        (() => {
          const ts = findTileset(state.tilesets, dialog.tilesetId)
          return ts ? (
            <TilePickerDialog
              tileset={ts}
              onSelect={(tile, span) => {
                dispatch({ type: 'SELECT_TILE', tile, span })
                closeDialog()
              }}
              onClose={closeDialog}
            />
          ) : null
        })()}

      {dialog?.kind === 'tilesetHelp' && (
        <HelpDialog
          overlayId="tilesetHelpOverlay"
          titleId="tilesetHelpTitle"
          title="Tileset help"
          onClose={closeDialog}
        >
          <TilesetHelpBody />
        </HelpDialog>
      )}

      {dialog?.kind === 'removeLayer' && removeLayer && (
        <ConfirmDialog
          overlayId="removeLayerOverlay"
          titleId="removeLayerTitle"
          descId="removeLayerDesc"
          title="Remove layer?"
          description={`Remove \u201C${removeLayer.name}\u201D? This will delete the layer and everything placed on it. This cannot be undone.`}
          confirmLabel="Remove"
          cancelBtnId="removeLayerCancelBtn"
          confirmBtnId="removeLayerConfirmBtn"
          onConfirm={() => {
            dispatch({ type: 'REMOVE_LAYER', id: removeLayer.id })
            closeDialog()
          }}
          onCancel={closeDialog}
        />
      )}

      {dialog?.kind === 'removeTileset' && removeTileset && (
        <ConfirmDialog
          overlayId="removeTilesetOverlay"
          titleId="removeTilesetTitle"
          descId="removeTilesetDesc"
          title="Remove tileset?"
          description={`Remove \u201C${removeTileset.name}\u201D? Tiles and objects placed from it will be cleared from the scene, on every layer. This cannot be undone.`}
          confirmLabel="Remove"
          cancelBtnId="removeTilesetCancelBtn"
          confirmBtnId="removeTilesetConfirmBtn"
          onConfirm={() => confirmRemoveTileset(removeTileset.id)}
          onCancel={closeDialog}
        />
      )}

      {dialog?.kind === 'export' && <ExportDialog onClose={closeDialog} />}
    </div>
  )
}

/** Composition only: the editor state lives in EditorProvider, and all
 *  interaction state lives in Editor. */
export default function App() {
  return (
    <EditorProvider>
      <Editor />
    </EditorProvider>
  )
}
