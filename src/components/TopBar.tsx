import { useRef, useState } from 'react'
import { useEditor } from '../state/editor'

interface TopBarProps {
  menuOpen: boolean
  onToggleMenu: () => void
  onNewSceneClick: () => void
  onImportClick: () => void
  onExportClick: () => void
}

/** Inline rename editor for the scene name. Same pattern as the layer
 *  rename input: commits on Enter or blur, cancels on Escape, and an
 *  empty name keeps the old one. */
function SceneRenameInput({
  name,
  onDone,
}: {
  name: string
  onDone: (newName: string | null) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const doneRef = useRef(false)

  function commit(): void {
    if (doneRef.current) return
    doneRef.current = true
    const newName = (inputRef.current?.value ?? '')
      .trim()
      .replace(/\s+/g, ' ')
    onDone(newName || null)
  }

  function cancel(): void {
    if (doneRef.current) return
    doneRef.current = true
    onDone(null)
  }

  return (
    <input
      ref={inputRef}
      type="text"
      className="scene-name-input"
      defaultValue={name}
      maxLength={60}
      aria-label="Rename scene"
      autoFocus
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          commit()
        } else if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          cancel()
        }
        e.stopPropagation()
      }}
      onBlur={commit}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.stopPropagation()}
    />
  )
}

/** Slim top bar — the scene name on the left (click to rename), the
 *  hamburger on the far right; its menu is where Export (and future
 *  global functions) live, so the scene keeps the rest of the screen. */
export function TopBar({
  menuOpen,
  onToggleMenu,
  onNewSceneClick,
  onImportClick,
  onExportClick,
}: TopBarProps) {
  const { state, dispatch } = useEditor()
  const [editingName, setEditingName] = useState(false)

  return (
    <header className="topbar">
      {editingName ? (
        <SceneRenameInput
          name={state.sceneName}
          onDone={(newName) => {
            if (newName) {
              dispatch({ type: 'SET_SCENE_NAME', name: newName })
            }
            setEditingName(false)
            document.getElementById('sceneNameBtn')?.focus()
          }}
        />
      ) : (
        <button
          id="sceneNameBtn"
          className="scene-name"
          type="button"
          aria-label={'Scene name ' + state.sceneName + ' — click to rename'}
          title="Click to rename"
          onClick={() => setEditingName(true)}
        >
          {state.sceneName}
        </button>
      )}
      <button
        id="menuBtn"
        className="menu-btn"
        type="button"
        aria-label="Open menu"
        title="Menu"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls="appMenu"
        onClick={(e) => {
          e.stopPropagation()
          onToggleMenu()
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M3 5h14M3 10h14M3 15h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <nav
        id="appMenu"
        className="app-menu"
        hidden={!menuOpen}
        role="menu"
        aria-label="Global actions"
      >
        <button
          id="menuNewScene"
          className="app-menu-item"
          type="button"
          role="menuitem"
          onClick={onNewSceneClick}
        >
          New Scene
        </button>
        <button
          id="menuImport"
          className="app-menu-item"
          type="button"
          role="menuitem"
          onClick={onImportClick}
        >
          Import scene…
        </button>
        <button
          id="menuExport"
          className="app-menu-item"
          type="button"
          role="menuitem"
          onClick={onExportClick}
        >
          Export<span className="menu-shortcut">Ctrl+E</span>
        </button>
      </nav>
    </header>
  )
}
