import { useEffect, useState, type ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import Sidebar from "./Sidebar"
import TopBar from "./TopBar"
import { useAuth } from "../hooks/useAuth"
import { useApi } from "../hooks/useApi"

type Theme = "light" | "dark"

interface AppShellProps {
  activeSection: string
  onSectionChange: (section: string) => void
  searchTerm: string
  onSearchChange: (term: string) => void
  tags: string[]
  onCreateNote: () => void
  children: ReactNode
  showSearch?: boolean
  initialCollapsed?: boolean
}

export default function AppShell({
  activeSection,
  onSectionChange,
  searchTerm,
  onSearchChange,
  tags,
  onCreateNote,
  children,
  showSearch = true,
  initialCollapsed = false,
}: AppShellProps) {
  const { user, setUser } = useAuth()
  const { request } = useApi()
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [theme, setTheme] = useState<Theme>(() => {
    if (user?.preferences?.theme) return user.preferences.theme
    return localStorage.getItem("themePreference") === "dark" ? "dark" : "light"
  })
  const [themeNotice, setThemeNotice] = useState("")
  const tagsQuery = useQuery({
    queryKey: ["workspace-tags"],
    queryFn: async () => {
      const response = await request("/notes?limit=1&archived=false&trashed=false")
      if (!Array.isArray(response.availableTags)) {
        throw new Error("Could not load note tags.")
      }
      return response.availableTags as string[]
    },
    enabled: tags.length === 0,
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem("themePreference", theme)
  }, [theme])

  useEffect(() => {
    if (user?.preferences?.theme) {
      setTheme(user.preferences.theme)
    }
  }, [user?.preferences?.theme])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return

      if (showSearch && event.key.toLowerCase() === "k") {
        event.preventDefault()
        document.getElementById("notes-search")?.focus()
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault()
        onCreateNote()
      }
    }

    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [onCreateNote, showSearch])

  const handleThemeToggle = async () => {
    const nextTheme: Theme = theme === "light" ? "dark" : "light"
    setTheme(nextTheme)
    setThemeNotice("")

    if (!user) return

    try {
      const response = await request("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          preferences: {
            theme: nextTheme,
            defaultNoteBg: user.preferences?.defaultNoteBg || "#fef5e7",
          },
        }),
      })
      if (response.user) {
        setUser(response.user)
        localStorage.setItem("user", JSON.stringify(response.user))
      }
    } catch (error) {
      console.error("Could not sync theme preference:", error)
      setThemeNotice("Theme saved on this device; account sync failed.")
    }
  }

  const handleSectionChange = (section: string) => {
    onSectionChange(section)
    setMobileOpen(false)
  }

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200 lg:flex">
      <Sidebar
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
        tags={tags.length ? tags : tagsQuery.data ?? []}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleCollapsed={() => setCollapsed((value) => !value)}
        theme={theme}
        onToggleTheme={handleThemeToggle}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <TopBar
          searchTerm={searchTerm}
          onSearchChange={onSearchChange}
          onCreateNote={onCreateNote}
          showSearch={showSearch}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onToggleSidebar={() => setCollapsed((value) => !value)}
          collapsed={collapsed}
        />
        {themeNotice && (
          <div role="status" className="border-b border-line bg-accent-soft px-5 py-2 text-sm text-ink">
            {themeNotice}
          </div>
        )}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  )
}
