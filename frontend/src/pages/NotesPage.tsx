import { useCallback, useEffect, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { motion, useReducedMotion } from "framer-motion"
import {
  ArrowDownAZ,
  Clock3,
  FileText,
  Heart,
  Pin,
  Plus,
  RefreshCw,
  StickyNote,
} from "lucide-react"
import { useNavigate, useSearchParams } from "react-router-dom"
import AppShell from "../components/AppShell"
import NoteCard, { type NotesView } from "../components/NoteCard"
import { useApi } from "../hooks/useApi"
import { useAuth } from "../hooks/useAuth"
import type { INote } from "../types"

const PAGE_SIZE = 12

interface NoteListData {
  notes: INote[]
  total: number
  page: number
  limit: number
  availableTags: string[]
}

interface DashboardData {
  recentNotes: INote[]
  pinnedNotes: INote[]
  total: number
  favoriteTotal: number
  pinnedTotal: number
  availableTags: string[]
}

function createListParams(options: {
  section: string
  search: string
  sort: string
  page: number
  limit: number
}) {
  const params = new URLSearchParams({
    page: String(options.page),
    limit: String(options.limit),
    sort: options.section === "recent" ? "newest" : options.sort,
  })

  const { section } = options
  if (section === "favorites") params.set("favorite", "true")
  if (section === "pinned") params.set("pinned", "true")
  if (section === "archive") params.set("archived", "true")
  if (section === "trash") params.set("trashed", "true")
  if (section.startsWith("tag:")) params.set("tags", section.slice(4))

  if (section !== "trash") params.set("trashed", "false")
  if (section !== "archive" && section !== "trash") params.set("archived", "false")
  if (options.search.trim()) params.set("q", options.search.trim())

  return params
}

function toNoteListData(response: {
  notes?: INote[]
  total?: number
  page?: number
  limit?: number
  availableTags?: string[]
}): NoteListData {
  if (!Array.isArray(response.notes)) {
    throw new Error("The notes response was not in the expected format.")
  }

  return {
    notes: response.notes,
    total: Number(response.total) || 0,
    page: Number(response.page) || 1,
    limit: Number(response.limit) || PAGE_SIZE,
    availableTags: Array.isArray(response.availableTags) ? response.availableTags : [],
  }
}

export default function NotesPage() {
  const { request } = useApi()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const reducedMotion = useReducedMotion()
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("q") || "")
  const [activeSection, setActiveSection] = useState(() => searchParams.get("section") || "all")
  const [sort, setSort] = useState("newest")
  const [view, setView] = useState<NotesView>("grid")
  const [page, setPage] = useState(1)
  const [toast, setToast] = useState("")
  const toastTimer = useRef<number | null>(null)

  const createNote = useCallback(() => navigate("/notes/new"), [navigate])
  const handleSectionChange = useCallback(
    (section: string) => {
      setActiveSection(section)
      const nextParams = new URLSearchParams(searchParams)
      if (section === "all") nextParams.delete("section")
      else nextParams.set("section", section)
      setSearchParams(nextParams, { replace: true })
    },
    [searchParams, setSearchParams],
  )
  const handleSearchChange = useCallback(
    (term: string) => {
      setSearchTerm(term)
      const nextParams = new URLSearchParams(searchParams)
      if (term.trim()) nextParams.set("q", term)
      else nextParams.delete("q")
      setSearchParams(nextParams, { replace: true })
    },
    [searchParams, setSearchParams],
  )

  useEffect(() => {
    setActiveSection(searchParams.get("section") || "all")
    setSearchTerm(searchParams.get("q") || "")
  }, [searchParams])

  useEffect(() => {
    setPage(1)
  }, [activeSection, searchTerm, sort])

  useEffect(
    () => () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    },
    [],
  )

  const showToast = (message: string) => {
    setToast(message)
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(""), 3200)
  }

  const notesQuery = useQuery({
    queryKey: ["notes", activeSection, searchTerm, sort, page],
    queryFn: async () => {
      const params = createListParams({
        section: activeSection,
        search: searchTerm,
        sort,
        page,
        limit: PAGE_SIZE,
      })
      return toNoteListData(await request(`/notes?${params.toString()}`))
    },
    placeholderData: (previousData) => previousData,
  })

  const dashboardQuery = useQuery<DashboardData>({
    queryKey: ["notes-dashboard"],
    queryFn: async () => {
      const recentParams = createListParams({
        section: "all",
        search: "",
        sort: "newest",
        page: 1,
        limit: 4,
      })
      const favoriteParams = createListParams({
        section: "favorites",
        search: "",
        sort: "newest",
        page: 1,
        limit: 1,
      })
      const pinnedParams = createListParams({
        section: "pinned",
        search: "",
        sort: "newest",
        page: 1,
        limit: 4,
      })
      const [recentResponse, favoriteResponse, pinnedResponse] = await Promise.all([
        request(`/notes?${recentParams.toString()}`),
        request(`/notes?${favoriteParams.toString()}`),
        request(`/notes?${pinnedParams.toString()}`),
      ])
      const recent = toNoteListData(recentResponse)
      const favorites = toNoteListData(favoriteResponse)
      const pinned = toNoteListData(pinnedResponse)

      return {
        recentNotes: recent.notes,
        pinnedNotes: pinned.notes,
        total: recent.total,
        favoriteTotal: favorites.total,
        pinnedTotal: pinned.total,
        availableTags: recent.availableTags,
      }
    },
    enabled: activeSection === "all" && !searchTerm.trim(),
  })

  const notes = notesQuery.data?.notes ?? []
  const total = notesQuery.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const tags = dashboardQuery.data?.availableTags ?? notesQuery.data?.availableTags ?? []
  const showDashboard = activeSection === "all" && !searchTerm.trim()
  const greetingName = user?.username?.trim().split(/\s+/)[0] || "there"
  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening"

  const refreshNotes = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["notes"] }),
      queryClient.invalidateQueries({ queryKey: ["notes-dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["workspace-tags"] }),
    ])
  }

  const handleFavorite = async (noteId: string, favorite: boolean) => {
    try {
      await request(`/notes/${noteId}/favorite`, {
        method: "PATCH",
        body: JSON.stringify({ favorite: !favorite }),
      })
      await refreshNotes()
      showToast(favorite ? "Removed from favorites" : "Added to favorites")
    } catch (error) {
      console.error("Could not update favorite:", error)
      showToast("Could not update favorite. Please try again.")
    }
  }

  const handlePinned = async (noteId: string, pinned: boolean) => {
    try {
      await request(`/notes/${noteId}/pinned`, {
        method: "PATCH",
        body: JSON.stringify({ pinned: !pinned }),
      })
      await refreshNotes()
      showToast(pinned ? "Note unpinned" : "Note pinned")
    } catch (error) {
      console.error("Could not update pinned status:", error)
      showToast("Could not update pinned status. Please try again.")
    }
  }

  const handlePinLock = async (noteId: string, pinEnabled: boolean) => {
    let pinCode: string | null = null
    if (pinEnabled) {
      if (!confirm("Remove the PIN from this note?")) return
    } else {
      pinCode = prompt("Choose a 4-digit PIN")
      if (pinCode === null) return
    }

    try {
      await request(`/notes/${noteId}/pin`, {
        method: "PATCH",
        body: JSON.stringify({ pinCode, enable: !pinEnabled }),
      })
      await refreshNotes()
      showToast(pinEnabled ? "Note PIN removed" : "Note protected")
    } catch (error) {
      console.error("Could not update note PIN:", error)
      showToast("Use a 4-digit PIN and try again.")
    }
  }

  const handleDuplicate = async (noteId: string) => {
    try {
      const response = await request(`/notes/${noteId}/duplicate`, { method: "POST" })
      await refreshNotes()
      if (response.note?._id) {
        navigate(`/notes/${response.note._id}`)
      } else {
        showToast("Note duplicated")
      }
    } catch (error) {
      console.error("Could not duplicate note:", error)
      showToast("Could not duplicate note. Please try again.")
    }
  }

  const handleArchive = async (noteId: string, archived: boolean) => {
    try {
      await request(`/notes/${noteId}/archive`, {
        method: "PATCH",
        body: JSON.stringify({ archived: !archived }),
      })
      await refreshNotes()
      showToast(archived ? "Note restored from archive" : "Note archived")
    } catch (error) {
      console.error("Could not update archive status:", error)
      showToast("Could not update the note. Please try again.")
    }
  }

  const handleDelete = async (noteId: string) => {
    if (!confirm("Move this note to Trash? You can restore it later.")) return

    try {
      await request(`/notes/${noteId}`, { method: "DELETE" })
      await refreshNotes()
      showToast("Moved to Trash")
    } catch (error) {
      console.error("Could not move note to trash:", error)
      showToast("Could not move the note to Trash. Please try again.")
    }
  }

  const handleRestore = async (noteId: string) => {
    try {
      await request(`/notes/${noteId}/restore`, { method: "POST" })
      await refreshNotes()
      showToast("Note restored")
    } catch (error) {
      console.error("Could not restore note:", error)
      showToast("Could not restore the note. Please try again.")
    }
  }

  const pageTitle =
    activeSection === "all"
      ? "All notes"
      : activeSection === "recent"
        ? "Recently edited"
        : activeSection === "favorites"
          ? "Favorites"
          : activeSection === "pinned"
            ? "Pinned notes"
            : activeSection === "archive"
              ? "Archive"
              : activeSection === "trash"
                ? "Trash"
                : activeSection.startsWith("tag:")
                  ? activeSection.slice(4)
                  : "Notes"

  const renderNote = (note: INote, index: number, cardView: NotesView = view) => (
    <NoteCard
      key={note._id}
      note={note}
      index={index}
      view={cardView}
      activeSection={activeSection}
      onToggleFavorite={handleFavorite}
      onTogglePinned={handlePinned}
      onTogglePin={handlePinLock}
      onDuplicate={handleDuplicate}
      onArchive={handleArchive}
      onDelete={handleDelete}
      onRestore={handleRestore}
    />
  )

  return (
    <AppShell
      activeSection={activeSection}
      onSectionChange={handleSectionChange}
      searchTerm={searchTerm}
      onSearchChange={handleSearchChange}
      tags={tags}
      onCreateNote={createNote}
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        {showDashboard && (
          <section aria-labelledby="welcome-heading" className="mb-10">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="mb-2 text-sm font-medium text-accent">{greeting}</p>
                <h1 id="welcome-heading" className="text-3xl font-semibold tracking-tight text-ink sm:text-[2rem]">
                  Welcome back, {greetingName}
                </h1>
                <p className="mt-2 text-sm text-muted sm:text-base">
                  Your ideas, organized in one calm workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={createNote}
                className="inline-flex h-11 w-fit items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-hover active:scale-[0.98]"
              >
                <Plus size={17} />
                Create a note
              </button>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: "Active notes", value: dashboardQuery.data?.total, icon: FileText, section: "all" },
                { label: "Favorites", value: dashboardQuery.data?.favoriteTotal, icon: Heart, section: "favorites" },
                { label: "Pinned", value: dashboardQuery.data?.pinnedTotal, icon: Pin, section: "pinned" },
              ].map(({ label, value, icon: Icon, section }, index) => (
                <motion.button
                  key={label}
                  type="button"
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: reducedMotion ? 0 : index * 0.04 }}
                  onClick={() => handleSectionChange(section)}
                  className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition hover:border-accent/30 hover:shadow-md sm:p-5"
                >
                  <span>
                    <span className="block text-sm text-muted">{label}</span>
                    <span className="mt-1 block text-2xl font-semibold tabular-nums text-ink">
                      {dashboardQuery.isLoading ? "—" : value ?? 0}
                    </span>
                  </span>
                  <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                    <Icon size={19} />
                  </span>
                </motion.button>
              ))}
            </div>

            {dashboardQuery.isError && (
              <p role="status" className="mt-3 text-sm text-danger">
                Overview counts could not be refreshed.
              </p>
            )}

            <div className="mt-7 grid gap-5 xl:grid-cols-2">
              <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Clock3 size={17} className="text-accent" />
                    <h2 className="text-sm font-semibold text-ink">Recently edited</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSectionChange("recent")}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    View all
                  </button>
                </div>
                {dashboardQuery.isLoading ? (
                  <div className="space-y-2" aria-label="Loading recently edited notes">
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="h-14 animate-pulse rounded-xl bg-surface-muted" />
                    ))}
                  </div>
                ) : dashboardQuery.data?.recentNotes.length ? (
                  <div className="grid gap-2">
                    {dashboardQuery.data.recentNotes.slice(0, 3).map((note, index) => renderNote(note, index, "list"))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-muted">
                    Your recent notes will show up here.
                  </p>
                )}
              </section>

              <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Pin size={17} className="text-accent" />
                    <h2 className="text-sm font-semibold text-ink">Pinned for later</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSectionChange("pinned")}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    View all
                  </button>
                </div>
                {dashboardQuery.isLoading ? (
                  <div className="space-y-2" aria-label="Loading pinned notes">
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="h-14 animate-pulse rounded-xl bg-surface-muted" />
                    ))}
                  </div>
                ) : dashboardQuery.data?.pinnedNotes.length ? (
                  <div className="grid gap-2">
                    {dashboardQuery.data.pinnedNotes.slice(0, 3).map((note, index) => renderNote(note, index, "list"))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-muted">
                    Pin a note to keep it close at hand.
                  </p>
                )}
              </section>
            </div>
          </section>
        )}

        <section aria-labelledby="workspace-heading">
          <div className="mb-5 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                Workspace
              </p>
              <h2 id="workspace-heading" className="mt-1 text-2xl font-semibold tracking-tight text-ink">
                {pageTitle}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {notesQuery.isFetching ? "Updating notes…" : `${total} ${total === 1 ? "note" : "notes"}`}
                {searchTerm.trim() ? ` matching “${searchTerm.trim()}”` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative">
                <span className="sr-only">Sort notes</span>
                <ArrowDownAZ size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="h-10 appearance-none rounded-xl border border-line bg-surface pl-9 pr-8 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="alphabetical">Alphabetical</option>
                </select>
              </label>
              <div className="flex h-10 items-center rounded-xl border border-line bg-surface p-1" role="group" aria-label="Notes layout">
                <button
                  type="button"
                  onClick={() => setView("grid")}
                  aria-pressed={view === "grid"}
                  className={`grid size-8 place-items-center rounded-lg ${view === "grid" ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-muted"}`}
                  aria-label="Grid view"
                >
                  <StickyNote size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setView("list")}
                  aria-pressed={view === "list"}
                  className={`grid size-8 place-items-center rounded-lg ${view === "list" ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-muted"}`}
                  aria-label="List view"
                >
                  <FileText size={16} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => notesQuery.refetch()}
                className="grid size-10 place-items-center rounded-xl border border-line bg-surface text-muted hover:bg-surface-muted hover:text-ink"
                aria-label="Refresh notes"
                title="Refresh"
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {notesQuery.isError ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
              <p className="font-semibold">We couldn’t load your notes.</p>
              <p className="mt-1">{notesQuery.error instanceof Error ? notesQuery.error.message : "Please try again."}</p>
              <button
                type="button"
                onClick={() => notesQuery.refetch()}
                className="mt-3 inline-flex items-center gap-2 font-semibold underline underline-offset-2"
              >
                <RefreshCw size={14} /> Try again
              </button>
            </div>
          ) : notesQuery.isLoading ? (
            <div
              className={view === "grid" ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-3"}
              role="status"
              aria-label="Loading notes"
            >
              {[0, 1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className={`animate-pulse rounded-2xl border border-line bg-surface p-5 ${
                    view === "grid" ? "h-52" : "h-24"
                  }`}
                >
                  <div className="h-4 w-2/5 rounded bg-surface-muted" />
                  <div className="mt-4 h-3 w-full rounded bg-surface-muted" />
                  <div className="mt-2 h-3 w-4/5 rounded bg-surface-muted" />
                  <span className="sr-only">Loading notes…</span>
                </div>
              ))}
            </div>
          ) : notes.length ? (
            <>
              <div className={view === "grid" ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-3"}>
                {notes.map((note, index) => renderNote(note, index))}
              </div>
              <div className="mt-6 flex items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || notesQuery.isFetching}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    className="h-9 rounded-lg border border-line bg-surface px-3 text-sm text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || notesQuery.isFetching}
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                    className="h-9 rounded-lg border border-line bg-surface px-3 text-sm text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
                <FileText size={22} />
              </span>
              <h3 className="mt-4 text-base font-semibold text-ink">
                {searchTerm.trim() ? "No matching notes" : activeSection === "all" ? "Your workspace is clear" : `No ${pageTitle.toLowerCase()} yet`}
              </h3>
              <p className="mt-1 max-w-sm text-sm text-muted">
                {searchTerm.trim()
                  ? "Try another search or clear the search field."
                  : activeSection === "all"
                    ? "Create your first note and keep your ideas in one place."
                    : "Notes that match this view will appear here."}
              </p>
              {activeSection === "all" && !searchTerm.trim() && (
                <button
                  type="button"
                  onClick={createNote}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  <Plus size={16} /> Create a note
                </button>
              )}
            </div>
          )}
        </section>
      </div>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-surface shadow-xl"
        >
          {toast}
        </div>
      )}
    </AppShell>
  )
}
