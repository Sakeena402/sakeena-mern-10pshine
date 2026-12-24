import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import JoditEditor from "jodit-react"
import {
  ArrowLeft,
  Archive,
  Check,
  Copy,
  Heart,
  LoaderCircle,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react"
import AppShell from "../components/AppShell"
import { useApi } from "../hooks/useApi"
import type { INote } from "../types"
import "jodit/es5/jodit.min.css"

interface NoteDraft {
  title: string
  content: string
  tags: string[]
}

export default function EditorPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { request } = useApi()
  const editor = useRef(null)
  const [title, setTitle] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [content, setContent] = useState("")
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)
  const draftRef = useRef<NoteDraft>({ title: "", content: "", tags: [] })
  const editVersion = useRef(0)

  const isNew = !id || id === "new"
  const { data: note, isLoading, error: noteError } = useQuery({
    queryKey: ["note", id],
    queryFn: async () => {
      const response = await request(`/notes/${id}`)
      if (!response.note) throw new Error("The note response was not in the expected format.")
      return response.note as INote
    },
    enabled: !isNew,
  })

  useEffect(() => {
    if (!note) return
    setTitle(note.title || "")
    setContent(note.content || "")
    setTags(note.tags || [])
    draftRef.current = {
      title: note.title || "",
      content: note.content || "",
      tags: note.tags || [],
    }
    setIsDirty(false)
    setSaveError("")
    const savedDate = note.updatedAt ? new Date(note.updatedAt) : null
    setLastSavedAt(savedDate && !Number.isNaN(savedDate.valueOf()) ? savedDate : null)
  }, [note])

  const createNoteMutation = useMutation({
    mutationFn: (data: Partial<INote>) =>
      request("/notes", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  })

  const updateNoteMutation = useMutation({
    mutationFn: (data: Partial<INote>) =>
      request(`/notes/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
  })

  const createNote = createNoteMutation.mutateAsync
  const updateNote = updateNoteMutation.mutateAsync

  const handleSave = useCallback(async () => {
    if (!isDirty || isSaving) return
    setIsSaving(true)
    setSaveError("")

    try {
      const getPayload = () => ({
        title: draftRef.current.title.trim() || "Untitled note",
        content: draftRef.current.content,
        tags: [...draftRef.current.tags],
      })

      if (isNew) {
        let savedVersion = editVersion.current
        let response = await createNote(getPayload())
        let savedNote = response.note as INote | undefined
        if (!savedNote?._id) throw new Error("The server saved no note ID.")

        while (savedVersion !== editVersion.current) {
          savedVersion = editVersion.current
          response = await request(`/notes/${savedNote._id}`, {
            method: "PUT",
            body: JSON.stringify(getPayload()),
          })
          savedNote = response.note as INote | undefined
          if (!savedNote?._id) throw new Error("The server did not confirm the latest note changes.")
        }

        setIsDirty(false)
        setLastSavedAt(new Date())
        navigate(`/notes/${savedNote._id}`, { replace: true })
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ["workspace-tags"] }),
          queryClient.invalidateQueries({ queryKey: ["notes"] }),
          queryClient.invalidateQueries({ queryKey: ["notes-dashboard"] }),
        ])
      } else {
        let savedVersion = editVersion.current
        let response = await updateNote(getPayload())
        let savedNote = response.note as INote | undefined
        while (savedVersion !== editVersion.current) {
          savedVersion = editVersion.current
          response = await updateNote(getPayload())
          savedNote = response.note as INote | undefined
        }
        if (savedNote) queryClient.setQueryData(["note", id], savedNote)
        setIsDirty(false)
        setLastSavedAt(new Date())
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ["notes"] }),
          queryClient.invalidateQueries({ queryKey: ["notes-dashboard"] }),
          queryClient.invalidateQueries({ queryKey: ["workspace-tags"] }),
        ])
      }
    } catch (error) {
      console.error("Could not save note:", error)
      setSaveError(error instanceof Error ? error.message : "Could not save note.")
    } finally {
      setIsSaving(false)
    }
  }, [createNote, id, isDirty, isNew, isSaving, navigate, queryClient, request, updateNote])

  useEffect(() => {
    if (!isDirty) return
    const timer = window.setTimeout(() => {
      void handleSave()
    }, 1100)
    return () => window.clearTimeout(timer)
  }, [handleSave, isDirty])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault()
        void handleSave()
      }
    }
    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [handleSave])

  const textContent = useMemo(
    () => new DOMParser().parseFromString(content, "text/html").body.textContent?.trim() || "",
    [content],
  )
  const wordCount = textContent ? textContent.split(/\s+/).length : 0
  const characterCount = textContent.length
  const editorConfig = useMemo(
    () => ({
      readonly: false,
      height: 440,
      toolbarSticky: false,
      showWordsCounter: false,
      showCharsCounter: false,
      toolbarAdaptive: true,
      placeholder: "Start writing your note...",
    }),
    [],
  )

  const markDirty = (changes: Partial<NoteDraft>) => {
    draftRef.current = { ...draftRef.current, ...changes }
    editVersion.current += 1
    setIsDirty(true)
    setSaveError("")
  }

  const updateNoteState = (updatedNote: INote) => {
    queryClient.setQueryData(["note", id], updatedNote)
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ["notes"] }),
      queryClient.invalidateQueries({ queryKey: ["notes-dashboard"] }),
    ])
  }

  const toggleProperty = async (property: "favorite" | "pinned") => {
    if (!note || !id || isNew) return
    const currentValue = Boolean(note[property])

    try {
      const response = await request(`/notes/${id}/${property}`, {
        method: "PATCH",
        body: JSON.stringify({ [property]: !currentValue }),
      })
      if (response.note) updateNoteState(response.note as INote)
    } catch (error) {
      console.error(`Could not update note ${property}:`, error)
      setSaveError(`Could not update ${property}. Please try again.`)
    }
  }

  const handleDuplicate = async () => {
    if (!id || isNew) return
    try {
      const response = await request(`/notes/${id}/duplicate`, { method: "POST" })
      if (!response.note?._id) throw new Error("The server did not return the duplicate note.")
      await queryClient.invalidateQueries({ queryKey: ["notes"] })
      navigate(`/notes/${response.note._id}`)
    } catch (error) {
      console.error("Could not duplicate note:", error)
      setSaveError(error instanceof Error ? error.message : "Could not duplicate note.")
    }
  }

  const handleArchive = async () => {
    if (!id || isNew || !note) return
    try {
      await request(`/notes/${id}/archive`, {
        method: "PATCH",
        body: JSON.stringify({ archived: !note.archived }),
      })
      await queryClient.invalidateQueries({ queryKey: ["notes"] })
      navigate("/notes")
    } catch (error) {
      console.error("Could not update note archive status:", error)
      setSaveError("Could not update the note. Please try again.")
    }
  }

  const handleTrash = async () => {
    if (!id || isNew || !confirm("Move this note to Trash? You can restore it later.")) return
    try {
      await request(`/notes/${id}`, { method: "DELETE" })
      await queryClient.invalidateQueries({ queryKey: ["notes"] })
      navigate("/notes?section=trash")
    } catch (error) {
      console.error("Could not move note to Trash:", error)
      setSaveError("Could not move the note to Trash.")
    }
  }

  const handleRestore = async () => {
    if (!id || isNew) return
    try {
      await request(`/notes/${id}/restore`, { method: "POST" })
      await queryClient.invalidateQueries({ queryKey: ["notes"] })
      navigate("/notes")
    } catch (error) {
      console.error("Could not restore note:", error)
      setSaveError("Could not restore the note.")
    }
  }

  const saveStatus = isSaving
    ? "Saving…"
    : saveError
      ? "Save failed"
      : isDirty
        ? "Unsaved changes"
        : lastSavedAt
          ? `Saved ${lastSavedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
          : "New note"

  const saveIcon = isSaving ? (
    <LoaderCircle size={15} className="animate-spin" />
  ) : saveError ? (
    <X size={15} className="text-danger" />
  ) : (
    <Check size={15} className={isDirty ? "text-muted" : "text-emerald-600"} />
  )

  return (
    <AppShell
      activeSection="all"
      onSectionChange={(section) => navigate(`/notes?section=${encodeURIComponent(section)}`)}
      searchTerm=""
      onSearchChange={() => undefined}
      tags={[]}
      onCreateNote={() => navigate("/notes/new")}
      showSearch={false}
      initialCollapsed
    >
      <div className="mx-auto flex min-h-[calc(100vh-68px)] w-full max-w-[1180px] flex-col px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/notes")}
              className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-muted hover:bg-surface-muted hover:text-ink"
              aria-label="Back to notes"
            >
              <ArrowLeft size={17} />
            </button>
            <div>
              <p className="text-xs font-medium text-muted">Writing space</p>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted" role="status" aria-live="polite">
                {saveIcon}
                <span>{saveStatus}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isNew && note && (
              <>
                <button
                  type="button"
                  onClick={() => void toggleProperty("favorite")}
                  aria-label={note.favorite ? "Remove from favorites" : "Add to favorites"}
                  title={note.favorite ? "Remove from favorites" : "Add to favorites"}
                  className={`grid size-9 place-items-center rounded-xl border border-line bg-surface transition hover:bg-accent-soft ${
                    note.favorite ? "text-accent" : "text-muted hover:text-accent"
                  }`}
                >
                  <Heart size={16} fill={note.favorite ? "currentColor" : "none"} />
                </button>
                <button
                  type="button"
                  onClick={() => void toggleProperty("pinned")}
                  aria-label={note.pinned ? "Unpin note" : "Pin note"}
                  title={note.pinned ? "Unpin note" : "Pin note"}
                  className={`grid size-9 place-items-center rounded-xl border border-line bg-surface transition hover:bg-accent-soft ${
                    note.pinned ? "text-accent" : "text-muted hover:text-accent"
                  }`}
                >
                  <Pin size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleDuplicate}
                  className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-muted hover:bg-surface-muted hover:text-ink"
                  aria-label="Duplicate note"
                  title="Duplicate note"
                >
                  <Copy size={16} />
                </button>
                {note.trashed ? (
                  <button
                    type="button"
                    onClick={handleRestore}
                    className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink hover:bg-surface-muted"
                  >
                    <RotateCcw size={15} /> Restore
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleArchive}
                      className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-muted hover:bg-surface-muted hover:text-ink"
                      aria-label={note.archived ? "Unarchive note" : "Archive note"}
                      title={note.archived ? "Unarchive note" : "Archive note"}
                    >
                      <Archive size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={handleTrash}
                      className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-muted hover:bg-red-50 hover:text-danger"
                      aria-label="Move note to Trash"
                      title="Move to Trash"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={!isDirty || isSaving}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-accent px-3.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
              Save
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-1 items-start justify-center pt-20" role="status">
            <div className="w-full max-w-3xl space-y-4">
              <div className="h-10 w-2/3 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-[420px] animate-pulse rounded-2xl bg-surface-muted" />
              <span className="sr-only">Loading note…</span>
            </div>
          </div>
        ) : noteError ? (
          <div role="alert" className="m-auto max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800">
            <p className="font-semibold">This note could not be opened.</p>
            <p className="mt-2 text-sm">{noteError instanceof Error ? noteError.message : "Please try again."}</p>
            <button type="button" onClick={() => navigate("/notes")} className="mt-4 font-semibold underline">
              Back to notes
            </button>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
            <input
              type="text"
              value={title}
              onChange={(event) => {
                const nextTitle = event.target.value
                setTitle(nextTitle)
                markDirty({ title: nextTitle })
              }}
              placeholder="Untitled note"
              aria-label="Note title"
              className="mb-5 w-full border-0 bg-transparent px-1 py-2 text-3xl font-semibold tracking-tight text-ink placeholder:text-muted/60 focus:outline-none focus:ring-0 sm:text-4xl"
            />

            <div className="mb-5 flex flex-wrap items-center gap-2">
              {tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
                  {tag}
                  <button
                    type="button"
                    onClick={() => {
                      const nextTags = tags.filter((item) => item !== tag)
                      setTags(nextTags)
                      markDirty({ tags: nextTags })
                    }}
                    aria-label={`Remove ${tag} tag`}
                    className="rounded-full hover:text-ink"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  const tag = tagInput.trim()
                  if (!tag || tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) return
                  const nextTags = [...tags, tag]
                  setTags(nextTags)
                  setTagInput("")
                  markDirty({ tags: nextTags })
                }}
                className="flex h-7 items-center gap-1 rounded-lg border border-dashed border-line px-2 text-muted focus-within:border-accent"
              >
                <Plus size={13} />
                <input
                  type="text"
                  value={tagInput}
                  onChange={(event) => setTagInput(event.target.value)}
                  aria-label="Add tag"
                  placeholder="Add tag"
                  className="w-20 border-0 bg-transparent p-0 text-xs text-ink placeholder:text-muted focus:outline-none focus:ring-0"
                />
              </form>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
              <JoditEditor
                ref={editor}
                value={content}
                config={editorConfig}
                onChange={(value) => {
                  setContent(value)
                  if (value !== content) markDirty({ content: value })
                }}
              />
            </div>

            {saveError && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {saveError}
              </p>
            )}
            <footer className="flex flex-wrap items-center justify-between gap-2 px-1 py-3 text-xs text-muted">
              <span>{wordCount} words · {characterCount} characters</span>
              <span>{lastSavedAt ? `Last saved ${lastSavedAt.toLocaleString()}` : "Changes save automatically"}</span>
            </footer>
          </div>
        )}
      </div>
    </AppShell>
  )
}
