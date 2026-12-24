import { useState, type MouseEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { motion, useReducedMotion } from "framer-motion"
import {
  Archive,
  Copy,
  Heart,
  LockKeyhole,
  MoreHorizontal,
  Pin,
  RotateCcw,
  Trash2,
} from "lucide-react"
import type { INote } from "../types"
import { useApi } from "../hooks/useApi"

export type NotesView = "grid" | "list"

interface NoteCardProps {
  note: INote
  view?: NotesView
  index?: number
  activeSection?: string
  onToggleFavorite?: (noteId: string, favorite: boolean) => void
  onTogglePinned?: (noteId: string, pinned: boolean) => void
  onTogglePin?: (noteId: string, pinEnabled: boolean) => void
  onDuplicate?: (noteId: string) => void
  onArchive?: (noteId: string, archived: boolean) => void
  onDelete?: (noteId: string) => void
  onRestore?: (noteId: string) => void
}

export default function NoteCard({
  note,
  view = "grid",
  index = 0,
  activeSection = "all",
  onToggleFavorite,
  onTogglePinned,
  onTogglePin,
  onDuplicate,
  onArchive,
  onDelete,
  onRestore,
}: NoteCardProps) {
  const { request } = useApi()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const reducedMotion = useReducedMotion()
  const preview = note.content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
  const updatedAt = new Date(note.updatedAt)
  const isInTrash = activeSection === "trash" || note.trashed

  const openNote = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (!note.pinEnabled) return

    event.preventDefault()
    const enteredPin = prompt("Enter the 4-digit PIN to continue")
    if (enteredPin === null) return

    try {
      await request(`/notes/${note._id}/unlock`, {
        method: "POST",
        body: JSON.stringify({ pinCode: enteredPin }),
      })
      navigate(`/notes/${note._id}`)
    } catch (error) {
      console.error("Could not unlock note:", error)
      alert("The PIN was incorrect or the note could not be opened.")
    }
  }

  const menuAction = (action?: () => void) => {
    setMenuOpen(false)
    action?.()
  }

  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: reducedMotion ? 0 : Math.min(index * 0.025, 0.15) }}
      className={`group relative min-w-0 overflow-visible rounded-2xl border border-line bg-surface transition duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-lg hover:shadow-slate-900/[0.04] ${
        view === "list" ? "flex items-start gap-4 p-4 sm:items-center" : "flex min-h-52 flex-col p-5"
      }`}
    >
      <div className={`min-w-0 flex-1 ${view === "list" ? "grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]" : ""}`}>
        <div className="flex min-w-0 items-start gap-3">
          <div className="min-w-0 flex-1">
            <Link
              to={`/notes/${note._id}`}
              onClick={openNote}
              className="line-clamp-1 text-[15px] font-semibold tracking-tight text-ink transition hover:text-accent focus-visible:rounded-sm"
            >
              {note.title || "Untitled note"}
            </Link>
            <p className="mt-2 line-clamp-3 min-h-[3.75rem] text-sm leading-6 text-muted">
              {note.pinEnabled ? "PIN-protected note" : preview || "No content yet."}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {note.pinned && (
              <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent" title="Pinned">
                <Pin size={15} />
              </span>
            )}
            {note.pinEnabled && (
              <span className="grid size-8 place-items-center rounded-lg bg-surface-muted text-muted" title="PIN protected">
                <LockKeyhole size={15} />
              </span>
            )}
            {onToggleFavorite && (
              <button
                type="button"
                aria-label={note.favorite ? "Remove from favorites" : "Add to favorites"}
                title={note.favorite ? "Remove from favorites" : "Add to favorites"}
                onClick={() => onToggleFavorite(note._id, Boolean(note.favorite))}
                className={`grid size-8 place-items-center rounded-lg transition hover:bg-accent-soft ${
                  note.favorite ? "text-accent" : "text-muted hover:text-accent"
                }`}
              >
                <Heart size={16} fill={note.favorite ? "currentColor" : "none"} />
              </button>
            )}
            {(onDuplicate || onTogglePinned || onTogglePin || onArchive || onDelete || onRestore) && (
              <div className="relative">
                <button
                  type="button"
                  aria-label="More note actions"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((open) => !open)}
                  className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-surface-muted hover:text-ink"
                >
                  <MoreHorizontal size={18} />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-9 z-20 w-48 rounded-xl border border-line bg-surface p-1.5 shadow-xl">
                    {onTogglePinned && (
                      <button
                        type="button"
                        onClick={() => menuAction(() => onTogglePinned(note._id, Boolean(note.pinned)))}
                        className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-ink hover:bg-surface-muted"
                      >
                        <Pin size={15} />
                        {note.pinned ? "Unpin note" : "Pin note"}
                      </button>
                    )}
                    {onTogglePin && (
                      <button
                        type="button"
                        onClick={() => menuAction(() => onTogglePin(note._id, Boolean(note.pinEnabled)))}
                        className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-ink hover:bg-surface-muted"
                      >
                        <LockKeyhole size={15} />
                        {note.pinEnabled ? "Remove PIN" : "Set PIN"}
                      </button>
                    )}
                    {onDuplicate && (
                      <button
                        type="button"
                        onClick={() => menuAction(() => onDuplicate(note._id))}
                        className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-ink hover:bg-surface-muted"
                      >
                        <Copy size={15} />
                        Duplicate
                      </button>
                    )}
                    {onArchive && !isInTrash && (
                      <button
                        type="button"
                        onClick={() => menuAction(() => onArchive(note._id, Boolean(note.archived)))}
                        className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-ink hover:bg-surface-muted"
                      >
                        <Archive size={15} />
                        {note.archived ? "Unarchive" : "Archive"}
                      </button>
                    )}
                    {onRestore && isInTrash && (
                      <button
                        type="button"
                        onClick={() => menuAction(() => onRestore(note._id))}
                        className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-ink hover:bg-surface-muted"
                      >
                        <RotateCcw size={15} />
                        Restore
                      </button>
                    )}
                    {onDelete && !isInTrash && (
                      <>
                        <div className="my-1 border-t border-line" />
                        <button
                          type="button"
                          onClick={() => menuAction(() => onDelete(note._id))}
                          className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-danger hover:bg-surface-muted"
                        >
                          <Trash2 size={15} />
                          Move to trash
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className={`mt-4 flex min-w-0 items-center justify-between gap-3 ${view === "list" ? "sm:mt-0 sm:justify-end" : ""}`}>
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {note.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="max-w-28 truncate rounded-md bg-surface-muted px-2 py-1 text-[11px] font-medium text-muted"
              >
                {tag}
              </span>
            ))}
            {note.tags.length > 3 && (
              <span className="rounded-md bg-surface-muted px-2 py-1 text-[11px] text-muted">
                +{note.tags.length - 3}
              </span>
            )}
          </div>
          <time dateTime={note.updatedAt} className="shrink-0 text-xs tabular-nums text-muted">
            {Number.isNaN(updatedAt.valueOf())
              ? "Recently"
              : updatedAt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </time>
        </div>
      </div>
    </motion.article>
  )
}
