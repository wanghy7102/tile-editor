# Tile Editor

A browser-only tile editor for building 2D tile scenes. No build step, no backend — open `index.html` in a browser.

## What it does

- Upload tileset PNGs, set the tile width and height for each
- Paint tiles onto a 20×15 scene (32×32 px tiles by default) by clicking or dragging from a tileset, or drag a tileset cell directly onto the scene
- Layers: add with `+`, rename by double-clicking a tab or right-clicking it, remove with confirmation, toggle visibility with the eye icon on each tab
- Tilesets work like layers: each tileset is a tab named after its uploaded file, `+` adds one, right-click removes it with confirmation
- Right-click the scene for Clear and Properties
- `?` buttons in the Layer and Tileset panes open help pop-ups
- Hamburger menu at the top for global actions

## Export

Hamburger menu → Export (Ctrl+E) downloads a ZIP containing:

- `scene.json` — the map data (grid, tilesets, layers and their tiles, visibility)
- `tilesets/` — the original uploaded tileset PNG files

No `scene.png` is included — the JSON plus the tileset images are the map.
