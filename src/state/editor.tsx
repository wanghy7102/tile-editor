import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import { DEFAULT_TILE_SIZE, SCENE_COLS, SCENE_ROWS } from '../model/constants'
import { makeEmptyGrid } from '../model/grid'
import type { Layer, PlacedTile, SelectedTile, Tileset } from '../model/types'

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
  nextTilesetId: number
  nextLayerId: number
  nextLayerNum: number
}

export type EditorAction =
  | { type: 'ADD_TILESET'; tileset: Tileset }
  | { type: 'SET_ACTIVE_TILESET'; id: number }
  | { type: 'REMOVE_TILESET'; id: number }
  | { type: 'ADD_LAYER' }
  | { type: 'SET_ACTIVE_LAYER'; id: number }
  | { type: 'SET_SCENE_NAME'; name: string }
  | {
      type: 'NEW_SCENE'
      name: string
      tileW: number
      tileH: number
      cols: number
      rows: number
    }
  | { type: 'IMPORT_SCENE'; state: EditorState }
  | { type: 'RENAME_LAYER'; id: number; name: string }
  | { type: 'TOGGLE_LAYER_VISIBILITY'; id: number }
  | { type: 'REMOVE_LAYER'; id: number }
  | { type: 'SELECT_TILE'; tile: SelectedTile | null }
  | { type: 'PLACE_TILE'; col: number; row: number; tile: PlacedTile }
  | { type: 'CLEAR_SCENE' }

function createLayer(
  id: number,
  name: string,
  cols: number,
  rows: number,
): Layer {
  return { id, name, visible: true, grid: makeEmptyGrid(cols, rows) }
}

export function initialState(): EditorState {
  const first = createLayer(1, 'Layer 1', SCENE_COLS, SCENE_ROWS)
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
    nextTilesetId: 1,
    nextLayerId: 2,
    nextLayerNum: 2,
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
        ? state.layers.map((layer) => ({
          ...layer,
          grid: makeEmptyGrid(state.sceneCols, state.sceneRows),
        }))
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
      // Clear any scene tiles that came from this tileset, on every layer.
      const layers = state.layers.map((layer) => ({
        ...layer,
        grid: layer.grid.map((row) =>
          row.map((cell) =>
            cell && cell.tilesetId === action.id ? null : cell,
          ),
        ),
      }))
      const selected =
        state.selected && state.selected.tilesetId === action.id
          ? null
          : state.selected
      const activeTilesetId =
        state.activeTilesetId === action.id
          ? tilesets.length > 0
            ? tilesets[Math.min(idx, tilesets.length - 1)].id
            : null
          : state.activeTilesetId
      return { ...state, tilesets, layers, selected, activeTilesetId }
    }
    case 'ADD_LAYER': {
      const layer = createLayer(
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
      const first = createLayer(1, 'Layer 1', action.cols, action.rows)
      return {
        tilesets: [],
        activeTilesetId: null,
        layers: [first],
        activeLayerId: first.id,
        sceneName: action.name,
        sceneCols: action.cols,
        sceneRows: action.rows,
        sceneTileW: action.tileW,
        sceneTileH: action.tileH,
        lastTileW: action.tileW,
        lastTileH: action.tileH,
        selected: null,
        nextTilesetId: 1,
        nextLayerId: 2,
        nextLayerNum: 2,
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
      return { ...state, layers, activeLayerId }
    }
    case 'SELECT_TILE': {
      return { ...state, selected: action.tile }
    }
    case 'PLACE_TILE': {
      const layer = activeLayer(state)
      if (!layer) return state
      const grid = layer.grid.map((row, r) =>
        r === action.row
          ? row.map((cell, c) =>
              c === action.col ? { ...action.tile } : cell,
            )
          : row,
      )
      return {
        ...state,
        layers: state.layers.map((l) =>
          l.id === layer.id ? { ...l, grid } : l,
        ),
      }
    }
    case 'CLEAR_SCENE': {
      return {
        ...state,
        layers: state.layers.map((layer) => ({
          ...layer,
          grid: makeEmptyGrid(state.sceneCols, state.sceneRows),
        })),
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
