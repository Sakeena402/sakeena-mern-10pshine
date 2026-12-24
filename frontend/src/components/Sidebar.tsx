import { useNavigate } from "react-router-dom"
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Heart,
  LogOut,
  Moon,
  Plus,
  Star,
  Sun,
  Tag,
  Trash2,
  UserRound,
} from "lucide-react"
import { useAuth } from "../hooks/useAuth"

interface SidebarProps {
  activeSection: string
  onSectionChange: (section: string) => void
  tags: string[]
  collapsed: boolean
  mobileOpen: boolean
  onCloseMobile: () => void
  onToggleCollapsed: () => void
  theme: "light" | "dark"
  onToggleTheme: () => void
}

interface SidebarPanelProps extends Omit<SidebarProps, "mobileOpen"> {
  mobile?: boolean
}

const sections = [
  { id: "all", label: "All notes", icon: FileText },
  { id: "recent", label: "Recently edited", icon: Clock3 },
  { id: "favorites", label: "Favorites", icon: Heart },
  { id: "pinned", label: "Pinned", icon: Star },
  { id: "archive", label: "Archive", icon: Archive },
  { id: "trash", label: "Trash", icon: Trash2 },
]

function SidebarPanel({
  activeSection,
  onSectionChange,
  tags,
  collapsed,
  onCloseMobile,
  onToggleCollapsed,
  theme,
  onToggleTheme,
  mobile = false,
}: SidebarPanelProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isCollapsed = collapsed && !mobile

  const selectSection = (section: string) => {
    onSectionChange(section)
    if (mobile) onCloseMobile()
  }

  const openProfile = () => {
    navigate("/profile")
    if (mobile) onCloseMobile()
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login")
    if (mobile) onCloseMobile()
  }

  return (
    <div className="flex h-full flex-col">
      <div className={`flex h-[72px] items-center border-b border-line ${isCollapsed ? "justify-center px-3" : "justify-between px-5"}`}>
        <button
          type="button"
          onClick={() => selectSection("all")}
          className="flex min-w-0 items-center gap-3 rounded-lg text-left"
          aria-label="Go to all notes"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-white shadow-sm">
            <FileText size={18} />
          </span>
          {!isCollapsed && (
            <span className="truncate text-[15px] font-semibold tracking-tight text-ink">
              Notepad
            </span>
          )}
        </button>
        {!mobile && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-muted hover:text-ink"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        )}
      </div>

      <div className={`px-3 pt-5 ${isCollapsed ? "px-2" : ""}`}>
        <button
          type="button"
          onClick={() => navigate("/notes/new")}
          className={`flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-hover active:scale-[0.98] ${
            isCollapsed ? "px-0" : ""
          }`}
          title="Create note"
        >
          <Plus size={17} />
          {!isCollapsed && <span>New note</span>}
        </button>
      </div>

      <nav aria-label="Notes navigation" className="mt-5 flex-1 overflow-y-auto px-3">
        <p className={`mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted ${isCollapsed ? "sr-only" : ""}`}>
          Workspace
        </p>
        <div className="space-y-1">
          {sections.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => selectSection(id)}
                title={isCollapsed ? label : undefined}
                className={`flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                  active
                    ? "bg-accent-soft font-semibold text-accent"
                    : "text-muted hover:bg-surface-muted hover:text-ink"
                } ${isCollapsed ? "justify-center px-0" : ""}`}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                {!isCollapsed && <span>{label}</span>}
              </button>
            )
          })}
        </div>

        <div className="mt-7">
          <div className={`mb-2 flex items-center justify-between px-3 ${isCollapsed ? "justify-center px-0" : ""}`}>
            {!isCollapsed && (
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                Tags
              </p>
            )}
            {!isCollapsed && tags.length > 0 && (
              <span className="text-[10px] tabular-nums text-muted">{tags.length}</span>
            )}
          </div>
          <div className="space-y-1">
            {tags.map((tagName) => {
              const id = `tag:${tagName}`
              const active = activeSection === id
              return (
                <button
                  key={tagName}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => selectSection(id)}
                  title={isCollapsed ? tagName : undefined}
                  className={`flex h-9 w-full items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                    active
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-muted hover:bg-surface-muted hover:text-ink"
                  } ${isCollapsed ? "justify-center px-0" : ""}`}
                >
                  <Tag size={16} />
                  {!isCollapsed && <span className="truncate">{tagName}</span>}
                </button>
              )
            })}
            {tags.length === 0 && !isCollapsed && (
              <p className="px-3 py-2 text-xs text-muted">Tags appear as you create them.</p>
            )}
          </div>
        </div>
      </nav>

      <div className={`space-y-1 border-t border-line p-3 ${isCollapsed ? "px-2" : ""}`}>
        <button
          type="button"
          onClick={onToggleTheme}
          title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          className={`flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-muted transition hover:bg-surface-muted hover:text-ink ${
            isCollapsed ? "justify-center px-0" : ""
          }`}
        >
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          {!isCollapsed && <span>{theme === "light" ? "Dark appearance" : "Light appearance"}</span>}
        </button>
        <button
          type="button"
          onClick={openProfile}
          aria-current={activeSection === "profile" ? "page" : undefined}
          title={isCollapsed ? "Account" : undefined}
          className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-surface-muted ${
            activeSection === "profile" ? "bg-accent-soft" : ""
          } ${
            isCollapsed ? "justify-center px-0" : ""
          }`}
        >
          {user?.profileImage ? (
            <img src={user.profileImage} alt="" className="size-8 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-muted text-muted">
              <UserRound size={16} />
            </span>
          )}
          {!isCollapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-ink">{user?.username || "Account"}</span>
              <span className="block truncate text-xs text-muted">{user?.email || "Profile and preferences"}</span>
            </span>
          )}
        </button>
        {!isCollapsed && (
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 w-full items-center gap-3 rounded-xl px-3 text-sm text-muted transition hover:bg-red-50 hover:text-danger dark:hover:bg-red-950/30"
          >
            <LogOut size={17} />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </div>
  )
}

export default function Sidebar(props: SidebarProps) {
  const { mobileOpen, onCloseMobile, ...panelProps } = props

  return (
    <>
      <div
        className={`fixed inset-0 z-40 lg:hidden ${mobileOpen ? "pointer-events-auto" : "pointer-events-none"}`}
        aria-hidden={!mobileOpen}
      >
        <button
          type="button"
          tabIndex={mobileOpen ? 0 : -1}
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className={`absolute inset-0 bg-slate-950/35 transition-opacity duration-200 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          aria-label="Mobile sidebar"
          inert={!mobileOpen}
          className={`absolute inset-y-0 left-0 w-[min(86vw,300px)] border-r border-line bg-surface shadow-2xl transition-transform duration-200 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <SidebarPanel {...panelProps} mobile onCloseMobile={onCloseMobile} />
        </aside>
      </div>

      <aside
        aria-label="Sidebar"
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-line bg-surface transition-[width] duration-200 lg:block ${
          props.collapsed ? "w-[76px]" : "w-64"
        }`}
      >
        <SidebarPanel {...panelProps} onCloseMobile={onCloseMobile} />
      </aside>
    </>
  )
}
