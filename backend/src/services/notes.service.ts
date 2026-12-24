import Note from "../models/Note"
import type { SortOrder } from "mongoose"

export type NoteSort = "newest" | "oldest" | "alphabetical"

export interface NoteListFilters {
  q?: string
  tags?: string[]
  archived?: boolean
  trashed?: boolean
  pinned?: boolean
  favorite?: boolean
  page?: number
  limit?: number
  sort?: NoteSort
}

export class NotesService {
  // async listNotes(
  //   userId: string,
  //   filters: {
  //     q?: string
  //     tags?: string[]
  //     archived?: boolean
  //     trashed?: boolean
  //     pinned?: boolean
  //     page?: number
  //     limit?: number
  //   },
  // ) {
  //   const page = filters.page || 1
  //   const limit = filters.limit || 10
  //   const skip = (page - 1) * limit

  //   const query: any = { owner: userId }

  //   if (filters.q) {
  //     query.$or = [{ title: { $regex: filters.q, $options: "i" } }, { plainText: { $regex: filters.q, $options: "i" } }]
  //   }

  //   if (filters.tags && filters.tags.length > 0) {
  //     query.tags = { $in: filters.tags }
  //   }

  //   if (filters.archived !== undefined) {
  //     query.archived = filters.archived
  //   }

  //   if (filters.trashed !== undefined) {
  //     query.trashed = filters.trashed
  //   }

  //   if (filters.pinned !== undefined) {
  //     query.pinned = filters.pinned
  //   }

  //   const notes = await Note.find(query).sort({ pinned: -1, lastEditedAt: -1 }).skip(skip).limit(limit)

  //   const total = await Note.countDocuments(query)

  //   return {
  //     notes,
  //     meta: { page, limit, total },
  //   }
  // }

  async listNotes(userId: string, filters: NoteListFilters) {
  const query: any = { owner: userId };

  if (filters.q) {
    query.$text = { $search: filters.q };
  }

  if (filters.tags && filters.tags.length > 0) {
    query.tags = { $all: filters.tags }; // 🔍 filter by all given tags
  }

  if (filters.archived !== undefined) {
    query.archived = filters.archived;
  } else if (filters.trashed !== true) {
    query.archived = false;
  }

  if (filters.trashed !== undefined) {
    query.trashed = filters.trashed;
  } else {
    query.trashed = false;
  }

  if (filters.pinned !== undefined) query.pinned = filters.pinned;
  if (filters.favorite !== undefined) query.favorite = filters.favorite;

  const page = Number.isInteger(filters.page) && filters.page! > 0 ? filters.page! : 1;
  const limit =
    Number.isInteger(filters.limit) && filters.limit! > 0
      ? Math.min(filters.limit!, 100)
      : 12;
  const skip = (page - 1) * limit;

  const sort: Record<string, SortOrder> =
    filters.sort === "alphabetical"
      ? { title: 1 as const, updatedAt: -1 as const }
      : filters.sort === "oldest"
        ? { updatedAt: 1 as const }
        : { updatedAt: -1 as const };

  const [notes, total, availableTags] = await Promise.all([
    Note.find(query).sort(sort).skip(skip).limit(limit),
    Note.countDocuments(query),
    Note.distinct("tags", { owner: userId, archived: false, trashed: false }),
  ]);
  return {
    notes,
    total,
    page,
    limit,
    availableTags: availableTags.filter((tag): tag is string => typeof tag === "string").sort(),
  };
}

  async getNote(noteId: string, userId: string) {
    const note = await Note.findOne({ _id: noteId, owner: userId })
    if (!note) {
      throw { status: 404, message: "Note not found" }
    }
    return note
  }

  async createNote(userId: string, data: { title?: string; content?: string; bgColor?: string; tags?: string[] }) {
    const note = new Note({
      owner: userId,
      title: data.title || "Untitled Note",
      content: data.content || "",
      plainText: this.extractPlainText(data.content || ""),
      bgColor: data.bgColor || "#fef5e7",
      tags: data.tags || [],
    })

    await note.save()
    return note
  }

  async updateNote(
    noteId: string,
    userId: string,
    data: { title?: string; content?: string; bgColor?: string; tags?: string[] },
  ) {
    const note = await Note.findOne({ _id: noteId, owner: userId })
    if (!note) {
      throw { status: 404, message: "Note not found" }
    }

    if (data.title !== undefined) note.title = data.title
    if (data.content !== undefined) {
      note.content = data.content
      note.plainText = this.extractPlainText(data.content)
    }
    if (data.bgColor !== undefined) note.bgColor = data.bgColor
    if (data.tags !== undefined) note.tags = data.tags

    note.lastEditedAt = new Date()
    note.version += 1

    await note.save()
    return note
  }

  async archiveNote(noteId: string, userId: string, archived: boolean) {
    const note = await Note.findOne({ _id: noteId, owner: userId })
    if (!note) {
      throw { status: 404, message: "Note not found" }
    }

    note.archived = archived
    note.lastEditedAt = new Date()
    await note.save()
    return note
  }

  async deleteNote(noteId: string, userId: string) {
    const note = await Note.findOne({ _id: noteId, owner: userId })
    if (!note) {
      throw { status: 404, message: "Note not found" }
    }

    note.trashed = true
    note.lastEditedAt = new Date()
    await note.save()
    return { success: true }
  }

  async restoreNote(noteId: string, userId: string) {
    const note = await Note.findOne({ _id: noteId, owner: userId })
    if (!note) {
      throw { status: 404, message: "Note not found" }
    }

    note.trashed = false
    note.lastEditedAt = new Date()
    await note.save()
    return note
  }

  async setNotePinned(noteId: string, userId: string, pinned: boolean) {
    const note = await Note.findOne({ _id: noteId, owner: userId })
    if (!note) {
      throw { status: 404, message: "Note not found" }
    }

    note.pinned = pinned
    note.lastEditedAt = new Date()
    await note.save()
    return note
  }

  async setNoteFavorite(noteId: string, userId: string, favorite: boolean) {
    const note = await Note.findOne({ _id: noteId, owner: userId })
    if (!note) {
      throw { status: 404, message: "Note not found" }
    }

    note.favorite = favorite
    note.lastEditedAt = new Date()
    await note.save()
    return note
  }

  async duplicateNote(noteId: string, userId: string) {
    const source = await Note.findOne({ _id: noteId, owner: userId })
    if (!source) {
      throw { status: 404, message: "Note not found" }
    }

    const duplicate = new Note({
      owner: userId,
      title: `${source.title || "Untitled Note"} (copy)`,
      content: source.content,
      plainText: source.plainText,
      bgColor: source.bgColor,
      tags: source.tags,
      favorite: false,
      pinned: false,
      pinEnabled: false,
      archived: false,
      trashed: false,
    })

    await duplicate.save()
    return duplicate
  }

  async setNotePin(noteId: string, userId: string, pinCode?: string, enable?: boolean) {
  const note = await Note.findOne({ _id: noteId, owner: userId }).select("+pinCode")
  if (!note) throw { status: 404, message: "Note not found" }

  if (enable) {
    if (!pinCode || !/^\d{4}$/.test(pinCode)) {
      throw { status: 400, message: "PIN must be a 4-digit number" }
    }
    note.pinCode = pinCode
    note.pinEnabled = true
  } else {
    note.pinCode = undefined
    note.pinEnabled = false
  }

  await note.save()
  return note
}

async unlockNote(noteId: string, userId: string, pinCode: string) {
  const note = await Note.findOne({ _id: noteId, owner: userId }).select("+pinCode")
  if (!note) throw { status: 404, message: "Note not found" }
  if (!note.pinEnabled) throw { status: 400, message: "Note not locked" }

  if (note.pinCode !== pinCode) {
    throw { status: 401, message: "Invalid PIN" }
  }

  return note
}

  private extractPlainText(html: string): string {
    return html.replace(/<[^>]*>/g, "").trim()
  }
}


export default new NotesService()
