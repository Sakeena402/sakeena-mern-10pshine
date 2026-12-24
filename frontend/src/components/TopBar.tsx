import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  UserRound,
} from "lucide-react"
import { useAuth } from "../hooks/useAuth"

interface TopBarProps {
  searchTerm: string
  onSearchChange: (term: string) => void
  onCreateNote: () => void
  onOpenMobileMenu: () => void
  onToggleSidebar: () => void
  collapsed: boolean
  showSearch?: boolean
}

export default function TopBar({
  searchTerm,
  onSearchChange,
  onCreateNote,
  onOpenMobileMenu,
  onToggleSidebar,
  collapsed,
  showSearch = true,
}: TopBarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate("/login")
  }

  return (
    <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-muted hover:text-ink lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={19} />
      </button>
      <button
        type="button"
        onClick={onToggleSidebar}
        className="hidden size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-muted hover:text-ink lg:grid"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
      </button>

      {showSearch ? (
        <label className="relative min-w-0 max-w-xl flex-1">
          <span className="sr-only">Search notes</span>
          <Search
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            id="notes-search"
            type="search"
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search notes..."
            className="h-10 w-full rounded-xl border border-line bg-canvas pl-10 pr-16 text-sm text-ink placeholder:text-muted focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted sm:inline">
            Ctrl K
          </kbd>
        </label>
      ) : (
        <div className="flex-1" />
      )}

      <button
        type="button"
        onClick={onCreateNote}
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-accent px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-hover active:scale-[0.98] sm:px-4"
      >
        <Plus size={17} />
        <span className="hidden sm:inline">New note</span>
      </button>

      <div className="relative shrink-0" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label="Open account menu"
          className="grid size-10 place-items-center overflow-hidden rounded-xl border border-line bg-surface-muted text-muted transition hover:border-accent/40 hover:text-ink"
        >
          {user?.profileImage ? (
            <img src={user.profileImage} alt="" className="size-full object-cover" />
          ) : (
            <UserRound size={18} />
          )}
        </button>
        {menuOpen && (
          <div className="absolute right-0 top-12 z-40 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-xl">
            <div className="border-b border-line px-3 py-2.5">
              <p className="truncate text-sm font-semibold text-ink">{user?.username || "Account"}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigate("/profile")
                setMenuOpen(false)
              }}
              className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm text-ink hover:bg-surface-muted"
            >
              <UserRound size={16} />
              Account profile
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm text-danger hover:bg-surface-muted"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
