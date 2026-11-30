/// <reference types="vite/client" />

/** A starter scene: a ready-made tileset (and layers) for a new scene. */
export interface SceneTemplate {
  id: string
  name: string
  description: string
  /** Tileset image, served from public/templates (relative, so it also
   *  works when the app is hosted under a sub-path). */
  tilesetUrl: string
  tilesetFile: string
  /** Names of the tile layers the scene starts with, bottom first. */
  layers: string[]
}

/** The tile size every bundled template tileset is drawn at. */
export const TEMPLATE_TILE_SIZE = 32

export const TEMPLATES: SceneTemplate[] = [
  {
    id: 'grassland',
    name: 'Grassland',
    description: 'Grass, dirt, water, trees and a little house.',
    tilesetUrl: `${import.meta.env.BASE_URL}templates/grassland.png`,
    tilesetFile: 'grassland.png',
    layers: ['Background', 'Foreground'],
  },
  {
    id: 'dungeon',
    name: 'Dungeon',
    description: 'Stone floors, brick walls, doors, chests and lava.',
    tilesetUrl: `${import.meta.env.BASE_URL}templates/dungeon.png`,
    tilesetFile: 'dungeon.png',
    layers: ['Background', 'Foreground'],
  },
  {
    id: 'space',
    name: 'Space station',
    description: 'Metal decks, hull panels, consoles and open space.',
    tilesetUrl: `${import.meta.env.BASE_URL}templates/space.png`,
    tilesetFile: 'space.png',
    layers: ['Background', 'Foreground'],
  },
]

export function findTemplate(id: string | undefined): SceneTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id)
}

/** Download a template's tileset image as a File, ready for the loader. */
export async function fetchTemplateTileset(t: SceneTemplate): Promise<File> {
  const res = await fetch(t.tilesetUrl)
  if (!res.ok) throw new Error('Could not load the ' + t.name + ' tileset.')
  const blob = await res.blob()
  return new File([blob], t.tilesetFile, { type: 'image/png' })
}
