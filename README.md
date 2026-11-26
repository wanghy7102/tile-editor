# Tile Editor

A browser-only tile editor for building 2D tile scenes. Built with Vite + React + TypeScript (strict). No backend — the built output is static files, hostable on GitHub Pages.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # type-checks with tsc and builds into dist/
npm run preview  # serve the production build locally
```

## What it does

- Upload tileset PNGs, set the tile width and height for each
- Paint tiles onto a 20×15 scene (32×32 px tiles by default) by clicking or dragging from a tileset, or drag a tileset cell directly onto the scene
- Layers: add with `+`, rename by double-clicking a tab or right-clicking it, remove with confirmation, toggle visibility with the eye icon on each tab
- Tilesets work like layers: each tileset is a tab named after its uploaded file, `+` adds one, right-click removes it with confirmation
- Right-click the scene for Clear and Properties
- `?` buttons in the Layer and Tileset panes open help pop-ups
- Hamburger menu at the top for global actions

## Project layout

- `src/App.tsx` — composition; dialogs, context menus, drag state, global keys
- `src/state/editor.tsx` — editor state (layers, tilesets, selection) as a reducer + context
- `src/state/tilesetLoader.ts` — loading an image file as a tileset
- `src/model/` — types, grid helpers, scene.json builder
- `src/canvas/drawing.ts` — canvas drawing (scene, tileset, grid lines, hover highlight)
- `src/components/` — TopBar, LayersPane, LayerTab, SceneCanvas, TilesetPane, TilesetCanvas, DragGhost, ContextMenu
- `src/components/dialogs/` — AddTileset, Properties, Help, Confirm, Export
- `src/export/` — ZIP export with JSZip

## Export

Hamburger menu → Export (Ctrl+E) downloads a ZIP containing:

- `scene.json` — the map data (grid, tilesets, layers and their tiles, visibility)
- `tilesets/` — the original uploaded tileset PNG files

No `scene.png` is included — the JSON plus the tileset images are the map.
