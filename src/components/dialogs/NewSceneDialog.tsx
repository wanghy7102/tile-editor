import { useRef, useState } from 'react'
import {
  DEFAULT_TILE_SIZE,
  MAX_SCENE_COLS,
  MAX_SCENE_ROWS,
  SCENE_COLS,
  SCENE_ROWS,
} from '../../model/constants'
import {
  clampWholeNumberMin,
  parseWholeNumber,
  wholeNumberKeyDown,
  wholeNumberPaste,
} from '../../model/numbers'

export interface NewSceneParams {
  name: string
  tileW: number
  tileH: number
  cols: number
  rows: number
}

interface NewSceneDialogProps {
  onCreate: (params: NewSceneParams) => void
  onClose: () => void
  /** First scene (page load): the dialog is the whole page — no Cancel
   *  (there is nothing to go back to) and no closing by clicking
   *  outside it, so the editor only appears once a scene is created. */
  isFirstScene?: boolean
}

/** "New scene" pop-up: name the scene, set the size of each cell, and
 *  set the layer dimensions. Create starts a fresh, empty scene with
 *  those parameters. An empty name falls back to "Untitled Scene". */
export function NewSceneDialog({
  onCreate,
  onClose,
  isFirstScene,
}: NewSceneDialogProps) {
  const nameInputRef = useRef<HTMLInputElement>(null)
  const cellWInputRef = useRef<HTMLInputElement>(null)
  const cellHInputRef = useRef<HTMLInputElement>(null)
  const colsInputRef = useRef<HTMLInputElement>(null)
  const rowsInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault()
    const name = (nameInputRef.current?.value ?? '')
      .trim()
      .replace(/\s+/g, ' ')
    const tileW = parseWholeNumber(cellWInputRef.current?.value ?? '')
    const tileH = parseWholeNumber(cellHInputRef.current?.value ?? '')
    if (tileW === null || tileH === null || tileW < 1 || tileH < 1) {
      setError(
        'Cell width and height must be whole numbers of at least 1 px.',
      )
      return
    }
    const cols = parseWholeNumber(colsInputRef.current?.value ?? '')
    const rows = parseWholeNumber(rowsInputRef.current?.value ?? '')
    if (
      cols === null ||
      rows === null ||
      cols < 1 ||
      cols > MAX_SCENE_COLS ||
      rows < 1 ||
      rows > MAX_SCENE_ROWS
    ) {
      setError(
        `Columns and rows must be whole numbers between 1 and ${MAX_SCENE_COLS}.`,
      )
      return
    }
    setError('')
    onCreate({ name: name || 'Untitled Scene', tileW, tileH, cols, rows })
  }

  return (
    <div
      id="newSceneOverlay"
      className={isFirstScene ? 'modal-overlay gating' : 'modal-overlay'}
      onClick={(e) => {
        if (!isFirstScene && e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="newSceneTitle"
      >
        <h2 id="newSceneTitle">New scene</h2>
        <p className="modal-sub">
          Start a fresh, empty scene. Set its name, the size of each cell,
          and the layer dimensions.
        </p>
        <form id="newSceneForm" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="sceneNameInput">Scene name</label>
            <input
              id="sceneNameInput"
              ref={nameInputRef}
              type="text"
              defaultValue="Untitled Scene"
              maxLength={60}
              autoFocus
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="cellWidth">Cell width</label>
              <input
                id="cellWidth"
                ref={cellWInputRef}
                type="number"
                min="1"
                max="4096"
                step="1"
                defaultValue={DEFAULT_TILE_SIZE}
                inputMode="numeric"
                onKeyDown={wholeNumberKeyDown}
                onPaste={wholeNumberPaste}
                onChange={clampWholeNumberMin}
              />
              <div className="unit">pixels per cell</div>
            </div>
            <div className="field">
              <label htmlFor="cellHeight">Cell height</label>
              <input
                id="cellHeight"
                ref={cellHInputRef}
                type="number"
                min="1"
                max="4096"
                step="1"
                defaultValue={DEFAULT_TILE_SIZE}
                inputMode="numeric"
                onKeyDown={wholeNumberKeyDown}
                onPaste={wholeNumberPaste}
                onChange={clampWholeNumberMin}
              />
              <div className="unit">pixels per cell</div>
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="sceneCols">Columns</label>
              <input
                id="sceneCols"
                ref={colsInputRef}
                type="number"
                min="1"
                max={MAX_SCENE_COLS}
                step="1"
                defaultValue={SCENE_COLS}
                inputMode="numeric"
                onKeyDown={wholeNumberKeyDown}
                onPaste={wholeNumberPaste}
                onChange={clampWholeNumberMin}
              />
              <div className="unit">cells across</div>
            </div>
            <div className="field">
              <label htmlFor="sceneRows">Rows</label>
              <input
                id="sceneRows"
                ref={rowsInputRef}
                type="number"
                min="1"
                max={MAX_SCENE_ROWS}
                step="1"
                defaultValue={SCENE_ROWS}
                inputMode="numeric"
                onKeyDown={wholeNumberKeyDown}
                onPaste={wholeNumberPaste}
                onChange={clampWholeNumberMin}
              />
              <div className="unit">cells down</div>
            </div>
          </div>
          <p id="newSceneError" className="form-error" role="alert">
            {error}
          </p>
          <div className="modal-actions">
            {!isFirstScene && (
              <button
                id="newSceneCancelBtn"
                className="btn btn-secondary"
                type="button"
                onClick={onClose}
              >
                Cancel
              </button>
            )}
            <button className="btn" type="submit">
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
