import { useState } from 'react'
import { findTileset } from '../../model/grid'
import { useEditor } from '../../state/editor'

interface ObjectDialogProps {
  layerId: number
  objectId: number
  onClose: () => void
}

interface PropRow {
  id: number
  key: string
  value: string
}

let nextRowId = 1

function propsToRows(
  props: Record<string, string | number | boolean>,
): PropRow[] {
  return Object.entries(props).map(([key, value]) => ({
    id: nextRowId++,
    key,
    value: typeof value === 'string' ? value : String(value),
  }))
}

/** A property value as typed: true/false become yes/no, a whole or
 *  decimal number becomes a number, anything else stays text. */
function inferValue(value: string): string | number | boolean {
  const v = value.trim()
  if (v === 'true') return true
  if (v === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(v)) {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return value
}

/** The usual attributes for each kind of object, filled in when the
 *  type is picked. */
const TYPE_DEFAULTS: Record<string, { type: string; props: [string, string][] }> = {
  door: {
    type: 'door',
    props: [
      ['locked', 'true'],
      ['key', ''],
    ],
  },
  chest: {
    type: 'chest',
    props: [
      ['locked', 'false'],
      ['contents', ''],
    ],
  },
  key: { type: 'key', props: [['id', '']] },
}

/** "Object properties" pop-up: the object's type and its attributes.
 *  The type is a word like door, chest or key; the attributes are
 *  key/value pairs — a door gets locked and which key opens it, a
 *  chest gets its contents, a key gets its id. */
export function ObjectDialog({ layerId, objectId, onClose }: ObjectDialogProps) {
  const { state, dispatch } = useEditor()
  const layer = state.layers.find(
    (l) => l.id === layerId && l.kind === 'object',
  )
  const object =
    layer && layer.kind === 'object'
      ? layer.objects.find((o) => o.id === objectId)
      : undefined
  const [type, setType] = useState(object?.type ?? '')
  const [rows, setRows] = useState<PropRow[]>(() =>
    propsToRows(object?.properties ?? {}),
  )
  if (!layer || !object) return null
  const tileset = findTileset(state.tilesets, object.tilesetId)

  function pickType(kind: string): void {
    const preset = TYPE_DEFAULTS[kind]
    if (preset) {
      setType(preset.type)
      setRows(
        preset.props.map(([key, value]) => ({ id: nextRowId++, key, value })),
      )
    } else {
      setType('')
      setRows([])
    }
  }

  function save(): void {
    const properties: Record<string, string | number | boolean> = {}
    for (const row of rows) {
      const key = row.key.trim()
      if (!key) continue
      properties[key] = inferValue(row.value)
    }
    dispatch({
      type: 'UPDATE_OBJECT',
      layerId,
      objectId,
      patch: { type: type.trim(), properties },
    })
    onClose()
  }

  function remove(): void {
    dispatch({ type: 'REMOVE_OBJECT', layerId, objectId })
    onClose()
  }

  return (
    <div
      id="objectOverlay"
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="objectTitle"
        aria-describedby="objectDesc"
      >
        <h2 id="objectTitle">Object properties</h2>
        <p id="objectDesc" className="modal-sub">
          Column {object.col + 1}, row {object.row + 1} · picture from{' '}
          {tileset ? tileset.name : 'a tileset'} (cell {object.tileCol + 1},{' '}
          {object.tileRow + 1})
        </p>
        <div className="field">
          <label htmlFor="objectType">Type</label>
          <input
            id="objectType"
            type="text"
            value={type}
            maxLength={40}
            placeholder="door, chest, key…"
            onChange={(e) => setType(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
            {(['door', 'chest', 'key'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                className="btn btn-secondary"
                onClick={() => pickType(kind)}
              >
                {kind[0].toUpperCase() + kind.slice(1)}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => pickType('custom')}
            >
              Custom
            </button>
          </div>
          <p className="help-body" style={{ margin: '6px 0 0' }}>
            Picking a type fills in its usual attributes below — a door gets{' '}
            <em>locked</em> and <em>key</em>, a chest gets <em>contents</em>, a
            key gets <em>id</em>.
          </p>
        </div>
        <div className="field">
          <label>Attributes</label>
          {rows.length === 0 && (
            <p className="help-body" style={{ margin: '0 0 6px' }}>
              No attributes yet — add one below.
            </p>
          )}
          {rows.map((row) => (
            <div
              key={row.id}
              style={{ display: 'flex', gap: 6, marginBottom: 6 }}
            >
              <input
                type="text"
                value={row.key}
                maxLength={40}
                placeholder="name"
                aria-label="Attribute name"
                style={{ flex: '1 1 0', minWidth: 0 }}
                onChange={(e) =>
                  setRows((rs) =>
                    rs.map((r) =>
                      r.id === row.id ? { ...r, key: e.target.value } : r,
                    ),
                  )
                }
              />
              <input
                type="text"
                value={row.value}
                maxLength={80}
                placeholder="value"
                aria-label="Attribute value"
                style={{ flex: '1 1 0', minWidth: 0 }}
                onChange={(e) =>
                  setRows((rs) =>
                    rs.map((r) =>
                      r.id === row.id ? { ...r, value: e.target.value } : r,
                    ),
                  )
                }
              />
              <button
                type="button"
                className="btn btn-secondary"
                aria-label={`Remove attribute ${row.key || 'row'}`}
                onClick={() =>
                  setRows((rs) => rs.filter((r) => r.id !== row.id))
                }
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setRows((rs) => [...rs, { id: nextRowId++, key: '', value: '' }])
            }
          >
            + Add attribute
          </button>
          <p className="help-body" style={{ margin: '6px 0 0' }}>
            A value of true or false becomes yes/no, a number becomes a
            number, anything else stays text.
          </p>
        </div>
        <div className="modal-actions">
          <button
            id="objectRemoveBtn"
            className="btn btn-secondary"
            type="button"
            onClick={remove}
          >
            Remove object
          </button>
          <span style={{ flex: '1 1 auto' }} />
          <button
            id="objectCancelBtn"
            className="btn btn-secondary"
            type="button"
            autoFocus
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            id="objectSaveBtn"
            className="btn"
            type="button"
            onClick={save}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
