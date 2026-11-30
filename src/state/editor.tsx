import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import { DEFAULT_TILE_SIZE, SCENE_COLS, SCENE_ROWS } from '../model/constants'
import { makeEmptyGrid } from '../model/grid'
import type {
  Layer,
  ObjectLayer,
  PlacedObject,
  PlacedTile,
  SelectedTile,
  TileLayer,
  Tileset,
} from '../model/types'

export interface EditorState {
  tilesets: Tileset[]
  activeTilesetId: number | null
  layers: Layer[]
  activeLayerId: number
  /** Name shown in the top bar; rename it by clicking it. */
  sceneName: string
  sceneCols: number
  sceneRows: number
  sceneTileW: number
  sceneTileH: number
  /** Tile size remembered from the last tileset added (for file drops). */
  lastTileW: number
  lastTileH: number
  selected: SelectedTile | null
  /** Size in cells of the selected block (a stamp); absent means 1×1. */
  selectedSpan?: { cols: number; rows: number }
  /** The object whose properties dialog is open (or highlighted). */
  selectedObject: { layerId: number; objectId: number } | null
  nextTilesetId: number
  nextLayerId: number
  nextLayerNum: number
  nextObjectId: number
}

export type EditorAction =
  | { type: 'ADD_TILESET'; tileset: Tileset }
  | { type: 'SET_ACTIVE_TILESET'; id: number }
  | { type: 'REMOVE_TILESET'; id: number }
  | { type: 'ADD_LAYER'; kind: 'tile' | 'object' }
  | { type: 'SET_ACTIVE_LAYER'; id: number }
  | { type: 'SET_SCENE_NAME'; name: string }
  | {
      type: 'NEW_SCENE'
      name: string
      tileW: number
      tileH: number
      cols: number
      rows: number
      /** Tile layer names to start with, bottom first (default: one layer). */
      layerNames?: string[]
    }
  | { type: 'IMPORT_SCENE'; state: EditorState }
  | { type: 'RENAME_LAYER'; id: number; name: string }
  | { type: 'TOGGLE_LAYER_VISIBILITY'; id: number }
  | { type: 'REMOVE_LAYER'; id: number }
  | {
      type: 'SELECT_TILE'
      tile: SelectedTile | null
      span?: { cols: number; rows: number }
    }
  | {
      type: 'PLACE_TILE'
      col: number
      row: number
      tile: PlacedTile
      /** Stamp size; the tile is the block's top-left cell. */
      span?: { cols: number; rows: number }
    }
  | {
      type: 'PLACE_OBJECT'
      col: number
      row: number
      tile: PlacedTile
    }
  | {
      type: 'UPDATE_OBJECT'
      layerId: number
      objectId: number
      patch: Partial<Pick<PlacedObject, 'type' | 'properties'>>
    }
  | { type: 'REMOVE_OBJECT'; layerId: number; objectId: number }
  | {
      type: 'SELECT_OBJECT'
      selection: { layerId: number; objectId: number } | null
    }
  | { type: 'CLEAR_SCENE' }

function createTileLayer(
  id: number,
  name: string,
  cols: number,
  rows: number,
): TileLayer {
  return { id, name, visible: true, kind: 'tile', grid: makeEmptyGrid(cols, rows) }
}

function createObjectLayer(id: number, name: string): ObjectLayer {
  return { id, name, visible: true, kind: 'object', objects: [] }
}

export function initialState(): EditorState {
  const first = createTileLayer(1, 'Layer 1', SCENE_COLS, SCENE_ROWS)
  return {
    tilesets: [],
    activeTilesetId: null,
    layers: [first],
    activeLayerId: first.id,
    sceneName: 'Untitled Scene',
    sceneCols: SCENE_COLS,
    sceneRows: SCENE_ROWS,
    sceneTileW: DEFAULT_TILE_SIZE,
    sceneTileH: DEFAULT_TILE_SIZE,
    lastTileW: DEFAULT_TILE_SIZE,
    lastTileH: DEFAULT_TILE_SIZE,
    selected: null,
    selectedObject: null,
    nextTilesetId: 1,
    nextLayerId: 2,
    nextLayerNum: 2,
    nextObjectId: 1,
  }
}

function activeLayer(state: EditorState): Layer | undefined {
  return state.layers.find((layer) => layer.id === state.activeLayerId)
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'ADD_TILESET': {
      const ts = action.tileset
      const isFirst = state.tilesets.length === 0
      // The first tileset sets the scene tile size and clears the scene,
      // matching the original single-file behaviour.
      const layers = isFirst
        ? state.layers.map((layer) =>
            layer.kind === 'tile'
              ? {
                  ...layer,
                  grid: makeEmptyGrid(state.sceneCols, state.sceneRows),
                }
              : { ...layer, objects: [] },
          )
        : state.layers
      return {
        ...state,
        tilesets: [...state.tilesets, ts],
        activeTilesetId: ts.id,
        layers,
        sceneTileW: isFirst ? ts.tileW : state.sceneTileW,
        sceneTileH: isFirst ? ts.tileH : state.sceneTileH,
        lastTileW: ts.tileW,
        lastTileH: ts.tileH,
        nextTilesetId: state.nextTilesetId + 1,
      }
    }
    case 'SET_ACTIVE_TILESET': {
      if (!state.tilesets.some((ts) => ts.id === action.id)) return state
      return { ...state, activeTilesetId: action.id }
    }
    case 'REMOVE_TILESET': {
      const idx = state.tilesets.findIndex((ts) => ts.id === action.id)
      if (idx < 0) return state
      const tilesets = state.tilesets.filter((ts) => ts.id !== action.id)
      // Clear any scene tiles that came from this tileset, on every
      // tile layer, and drop any objects that used its picture.
      const layers = state.layers.map((layer) => {
        if (layer.kind === 'tile') {
          return {
            ...layer,
            grid: layer.grid.map((row) =>
              row.map((cell) =>
                cell && cell.tilesetId === action.id ? null : cell,
              ),
            ),
          }
        }
        return {
          ...layer,
          objects: layer.objects.filter(
            (obj) => obj.tilesetId !== action.id,
          ),
        }
      })
      const selected =
        state.selected && state.selected.tilesetId === action.id
          ? null
          : state.selected
      const selectedObject = (() => {
        if (!state.selectedObject) return null
        const layer = layers.find(
          (l) => l.id === state.selectedObject?.layerId,
        )
        if (!layer || layer.kind !== 'object') return null
        return layer.objects.some(
          (obj) => obj.id === state.selectedObject?.objectId,
        )
          ? state.selectedObject
          : null
      })()
      const activeTilesetId =
        state.activeTilesetId === action.id
          ? tilesets.length > 0
            ? tilesets[Math.min(idx, tilesets.length - 1)].id
            : null
          : state.activeTilesetId
      return { ...state, tilesets, layers, selected, selectedObject, activeTilesetId }
    }
    case 'ADD_LAYER': {
      const layer =
        action.kind === 'object'
          ? createObjectLayer(state.nextLayerId, 'Objects ' + state.nextLayerNum)
          : createTileLayer(
              state.nextLayerId,
              'Layer ' + state.nextLayerNum,
              state.sceneCols,
              state.sceneRows,
            )
      return {
        ...state,
        layers: [...state.layers, layer],
        activeLayerId: layer.id,
        nextLayerId: state.nextLayerId + 1,
        nextLayerNum: state.nextLayerNum + 1,
      }
    }
    case 'SET_ACTIVE_LAYER': {
      if (!state.layers.some((layer) => layer.id === action.id)) return state
      return { ...state, activeLayerId: action.id }
    }
    case 'SET_SCENE_NAME': {
      return { ...state, sceneName: action.name }
    }
    case 'NEW_SCENE': {
      // A fresh, empty scene: one empty layer, no tilesets, ids reset.
      const names =
        action.layerNames && action.layerNames.length > 0
          ? action.layerNames
          : ['Layer 1']
      const newLayers = names.map((name, i) =>
        createTileLayer(i + 1, name, action.cols, action.rows),
      )
      const first = newLayers[0]
      return {
        tilesets: [],
        activeTilesetId: null,
        layers: newLayers,
        activeLayerId: first.id,
        sceneName: action.name,
        sceneCols: action.cols,
        sceneRows: action.rows,
        sceneTileW: action.tileW,
        sceneTileH: action.tileH,
        lastTileW: action.tileW,
        lastTileH: action.tileH,
        selected: null,
        selectedObject: null,
        nextTilesetId: 1,
        nextLayerId: newLayers.length + 1,
        nextLayerNum: newLayers.length + 1,
        nextObjectId: 1,
      }
    }
    case 'IMPORT_SCENE': {
      // Replace the whole editor with an imported scene's state.
      return action.state
    }
    case 'RENAME_LAYER': {
      return {
        ...state,
        layers: state.layers.map((layer) =>
          layer.id === action.id ? { ...layer, name: action.name } : layer,
        ),
      }
    }
    case 'TOGGLE_LAYER_VISIBILITY': {
      return {
        ...state,
        layers: state.layers.map((layer) =>
          layer.id === action.id
            ? { ...layer, visible: layer.visible === false ? true : false }
            : layer,
        ),
      }
    }
    case 'REMOVE_LAYER': {
      if (state.layers.length <= 1) return state
      const idx = state.layers.findIndex((layer) => layer.id === action.id)
      if (idx < 0) return state
      const layers = state.layers.filter((layer) => layer.id !== action.id)
      const activeLayerId =
        state.activeLayerId === action.id
          ? layers[Math.min(idx, layers.length - 1)].id
          : state.activeLayerId
      const selectedObject =
        state.selectedObject?.layerId === action.id
          ? null
          : state.selectedObject
      return { ...state, layers, activeLayerId, selectedObject }
    }
    case 'SELECT_TILE': {
      return { ...state, selected: action.tile, selectedSpan: action.span }
    }
    case 'PLACE_TILE': {
      const layer = activeLayer(state)
      if (!layer || layer.kind !== 'tile') return state
      const ts = state.tilesets.find((t) => t.id === action.tile.tilesetId)
      const spanCols = action.span?.cols ?? 1
      const spanRows = action.span?.rows ?? 1
      const grid = layer.grid.map((row) => row.slice())
      for (let dr = 0; dr < spanRows; dr++) {
        for (let dc = 0; dc < spanCols; dc++) {
          const r = action.row + dr
          const c = action.col + dc
          const tc = action.tile.col + dc
          const tr = action.tile.row + dr
          if (r >= grid.length || c >= (grid[r]?.length ?? 0)) continue
          if (ts && (tc >= ts.cols || tr >= ts.rows)) continue
          grid[r][c] = { tilesetId: action.tile.tilesetId, col: tc, row: tr }
        }
      }
      return {
        ...state,
        layers: state.layers.map((l) =>
          l.id === layer.id ? { ...l, grid } : l,
        ),
      }
    }
    case 'PLACE_OBJECT': {
      const layer = activeLayer(state)
      if (!layer || layer.kind !== 'object') return state
      // One object per cell on this layer: placing on an occupied cell
      // replaces the object there.
      const object: PlacedObject = {
        id: state.nextObjectId,
        type: '',
        col: action.col,
        row: action.row,
        tilesetId: action.tile.tilesetId,
        tileCol: action.tile.col,
        tileRow: action.tile.row,
        properties: {},
      }
      const objects = [
        ...layer.objects.filter(
          (obj) => !(obj.col === action.col && obj.row === action.row),
        ),
        object,
      ]
      return {
        ...state,
        layers: state.layers.map((l) =>
          l.id === layer.id ? { ...l, objects } : l,
        ),
        selectedObject: { layerId: layer.id, objectId: object.id },
        nextObjectId: state.nextObjectId + 1,
      }
    }
    case 'UPDATE_OBJECT': {
      return {
        ...state,
        layers: state.layers.map((layer) => {
          if (layer.id !== action.layerId || layer.kind !== 'object') {
            return layer
          }
          return {
            ...layer,
            objects: layer.objects.map((obj) =>
              obj.id === action.objectId
                ? { ...obj, ...action.patch }
                : obj,
            ),
          }
        }),
      }
    }
    case 'REMOVE_OBJECT': {
      return {
        ...state,
        layers: state.layers.map((layer) => {
          if (layer.id !== action.layerId || layer.kind !== 'object') {
            return layer
          }
          return {
            ...layer,
            objects: layer.objects.filter(
              (obj) => obj.id !== action.objectId,
            ),
          }
        }),
        selectedObject:
          state.selectedObject?.layerId === action.layerId &&
          state.selectedObject?.objectId === action.objectId
            ? null
            : state.selectedObject,
      }
    }
    case 'SELECT_OBJECT': {
      return { ...state, selectedObject: action.selection }
    }
    case 'CLEAR_SCENE': {
      return {
        ...state,
        layers: state.layers.map((layer) =>
          layer.kind === 'tile'
            ? {
                ...layer,
                grid: makeEmptyGrid(state.sceneCols, state.sceneRows),
              }
            : { ...layer, objects: [] },
        ),
        selectedObject: null,
      }
    }
    default:
      return state
  }
}

interface EditorContextValue {
  state: EditorState
  dispatch: React.Dispatch<EditorAction>
}

const EditorContext = createContext<EditorContextValue | null>(null)

export function EditorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(editorReducer, undefined, initialState)
  const value = useMemo(() => ({ state, dispatch }), [state])
  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  )
}

export function useEditor(): EditorContextValue {
  const ctx = useContext(EditorContext)
  if (!ctx) throw new Error('useEditor must be used inside EditorProvider')
  return ctx
}
