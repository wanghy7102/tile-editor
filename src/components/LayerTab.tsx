import { useRef } from 'react'
import { useEditor } from '../state/editor'
import type { Layer } from '../model/types'

const EYE_OPEN = (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M2.5 12S5.5 5.5 12 5.5 21.5 12 21.5 12 18.5 18.5 12 18.5 2.5 12 2.5 12Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
  </svg>
)

const EYE_CLOSED = (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M4 4l16 16"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M9.9 6.2A9.4 9.4 0 0 1 12 6c6.5 0 9.5 6 9.5 6a17.6 17.6 0 0 1-2.7 3.4M6.1 8A16.9 16.9 0 0 0 2.5 12S5.5 18 12 18c1.2 0 2.3-.2 3.3-.6"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.9 9.9a3 3 0 0 0 4.2 4.2"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
)

function focusSceneCanvas(): void {
  document.getElementById('sceneCanvas')?.focus()
}

/** Inline rename editor for a layer tab. Mounted fresh each time a rename
 *  starts, so its value and done-flag never go stale. Commits on Enter or
 *  blur; cancels on Escape. An empty name keeps the old one. */
function LayerRenameInput({
  layer,
  onDone,
}: {
  layer: Layer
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
    focusSceneCanvas()
  }

  function cancel(): void {
    if (doneRef.current) return
    doneRef.current = true
    onDone(null)
    focusSceneCanvas()
  }

  return (
    <div
      className="layer-tab editing"
      role="tab"
      aria-selected="true"
      data-layer-id={layer.id}
    >
      <input
        ref={inputRef}
        type="text"
        className="layer-rename-input"
        defaultValue={layer.name}
        maxLength={60}
        aria-label="Rename layer"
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
        onDoubleClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.stopPropagation()}
      />
    </div>
  )
}

interface LayerTabProps {
  layer: Layer
  isActive: boolean
  /** True while this tab is being renamed inline. */
  isEditing: boolean
  onActivate: () => void
  onRenameStart: () => void
  onRenameEnd: () => void
  onContextMenu: (x: number, y: number) => void
}

/** One layer tab: name, eye toggle, click to activate, double-click or
 *  F2 to rename inline, right-click for Rename / Remove. */
export function LayerTab({
  layer,
  isActive,
  isEditing,
  onActivate,
  onRenameStart,
  onRenameEnd,
  onContextMenu,
}: LayerTabProps) {
  const { dispatch } = useEditor()

  const isVisible = layer.visible !== false

  if (isEditing) {
    return (
      <LayerRenameInput
        layer={layer}
        onDone={(newName) => {
          if (newName) {
            dispatch({ type: 'RENAME_LAYER', id: layer.id, name: newName })
          }
          onRenameEnd()
        }}
      />
    )
  }

  return (
    <div
      className={
        'layer-tab' +
        (isVisible ? '' : ' layer-hidden') +
        (layer.kind === 'object' ? ' layer-object' : '')
      }
      role="tab"
      tabIndex={0}
      data-layer-id={layer.id}
      aria-selected={isActive}
      aria-label={
        layer.name +
        (layer.kind === 'object' ? ' (object layer)' : '') +
        (isActive ? ' (active layer)' : '') +
        (isVisible ? '' : ' (hidden)') +
        ' — double-click or tap again to rename, right-click for options'
      }
      title="Double-click (or tap again) to rename · Right-click for options"
      onClick={() => {
        // On touch screens there is no double-click or right-click, so
        // tapping the already-active tab renames it.
        if (isActive && window.matchMedia('(pointer: coarse)').matches) {
          onRenameStart()
        } else {
          onActivate()
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onActivate()
        } else if (e.key === 'F2') {
          e.preventDefault()
          onRenameStart()
        }
      }}
      onDoubleClick={(e) => {
        e.preventDefault()
        onRenameStart()
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        onContextMenu(e.clientX, e.clientY)
      }}
    >
      {layer.kind === 'object' && (
        <span
          className="layer-kind-dot"
          aria-hidden="true"
          title="Object layer"
        >
          ●
        </span>
      )}
      <span className="layer-tab-name">{layer.name}</span>
      <button
        type="button"
        className="layer-eye-btn"
        aria-label={(isVisible ? 'Hide layer ' : 'Show layer ') + layer.name}
        aria-pressed={isVisible}
        title={isVisible ? 'Hide layer' : 'Show layer'}
        onClick={(e) => {
          e.stopPropagation()
          dispatch({ type: 'TOGGLE_LAYER_VISIBILITY', id: layer.id })
        }}
        onDoubleClick={(e) => {
          e.stopPropagation()
          e.preventDefault()
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => {
          e.stopPropagation()
          e.preventDefault()
          onContextMenu(e.clientX, e.clientY)
        }}
      >
        {isVisible ? EYE_OPEN : EYE_CLOSED}
      </button>
    </div>
  )
}
