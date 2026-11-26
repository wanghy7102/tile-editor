interface TopBarProps {
  menuOpen: boolean
  onToggleMenu: () => void
  onExportClick: () => void
}

/** Slim top bar — home for global actions. Just the hamburger button on
 *  the left; its menu is where Export (and future global functions) live,
 *  so the scene keeps the rest of the screen. */
export function TopBar({ menuOpen, onToggleMenu, onExportClick }: TopBarProps) {
  return (
    <header className="topbar">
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
