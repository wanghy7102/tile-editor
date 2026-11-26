import { useLayoutEffect, useRef, useState } from 'react'

export interface ContextMenuItem {
  label: string
  danger?: boolean
  disabled?: boolean
  onClick: () => void
}

interface ContextMenuProps {
  id: string
  x: number
  y: number
  label: string
  items: ContextMenuItem[]
}

/** A small pop-up menu anchored at a pointer position, clamped inside
 *  the viewport. The first enabled item is focused on open. */
export function ContextMenu({ id, x, y, label, items }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: x, top: y })

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const w = el.offsetWidth || 180
    const h = el.offsetHeight || 88
    setPos({
      left: Math.max(8, Math.min(x, window.innerWidth - w - 8)),
      top: Math.max(8, Math.min(y, window.innerHeight - h - 8)),
    })
  }, [x, y])

  const firstEnabled = items.findIndex((item) => !item.disabled)

  return (
    <div
      ref={ref}
      id={id}
      className="context-menu"
      role="menu"
      aria-label={label}
      style={{ left: pos.left, top: pos.top }}
    >
      {items.map((item, i) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          className={
            'context-menu-item' + (item.danger ? ' danger' : '')
          }
          disabled={item.disabled}
          autoFocus={i === firstEnabled}
          onClick={item.onClick}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
