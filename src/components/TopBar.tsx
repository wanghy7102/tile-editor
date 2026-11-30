import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

function initialTheme(): Theme {
  const saved = localStorage.getItem('theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

interface TopBarProps {
  menuOpen: boolean
  onToggleMenu: () => void
  onNewSceneClick: () => void
  onImportClick: () => void
  onExportClick: () => void
}

/** Slim top bar — the hamburger on the left (its menu is where Export and
 *  other global functions live) and a light/dark theme toggle on the right. */
export function TopBar({
  menuOpen,
  onToggleMenu,
  onNewSceneClick,
  onImportClick,
  onExportClick,
}: TopBarProps) {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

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
      <button
        id="themeBtn"
        className="menu-btn theme-btn"
        type="button"
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      >
        {theme === 'dark' ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
        )}
      </button>
    </header>
  )
}
