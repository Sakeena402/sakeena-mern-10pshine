import type { Response } from "express"
import notesService from "../services/notes.service"
import type { AuthRequest } from "../middlewares/auth.middleware"
import logger from "../utils/logger"
import { getCachedJson, setCachedJson, invalidateUserNoteCache } from "../services/cache.service"

// export const listNotes = async (req: AuthRequest, res: Response) => {
//   try {
//     if (!req.user) {
//       return res.status(401).json({ success: false, message: "Not authenticated" })
//     }

//     const filters = {
//       q: req.query.q as string,
//       tags: req.query.tags ? (Array.isArray(req.query.tags) ? req.query.tags : [req.query.tags]) : undefined,
//       archived: req.query.archived ? req.query.archived === "true" : undefined,
//       trashed: req.query.trashed ? req.query.trashed === "true" : undefined,
//       pinned: req.query.pinned ? req.query.pinned === "true" : undefined,
//       page: req.query.page ? Number.parseInt(req.query.page as string) : 1,
//       limit: req.query.limit ? Number.parseInt(req.query.limit as string) : 10,
//     }

//     const result = await notesService.listNotes(req.user.id, filters)
//     res.status(200).json({ success: true, ...result })
//   } catch (error: any) {
//     logger.error("List notes error:", error)
//     res.status(error.status || 500).json({
//       success: false,
//       message: error.message || "Failed to fetch notes",
//     })
//   }
// }

export const listNotes = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    const rawTags =
      req.query.tags === undefined
        ? undefined
        : Array.isArray(req.query.tags)
          ? req.query.tags
          : [req.query.tags]
    const tags = rawTags
      ?.filter((tag): tag is string => typeof tag === "string")
      .flatMap((tag) => tag.split(","))

    const filters = {
      q: req.query.q as string,
      tags,
      archived: req.query.archived ? req.query.archived === "true" : undefined,
      trashed: req.query.trashed ? req.query.trashed === "true" : undefined,
      pinned: req.query.pinned ? req.query.pinned === "true" : undefined,
      favorite: req.query.favorite ? req.query.favorite === "true" : undefined,
      page: req.query.page ? Number.parseInt(req.query.page as string) : 1,
      limit: req.query.limit ? Number.parseInt(req.query.limit as string) : 10,
      sort: ["newest", "oldest", "alphabetical"].includes(req.query.sort as string)
        ? (req.query.sort as "newest" | "oldest" | "alphabetical")
        : "newest",
    };

    const cacheKey = `notes:${req.user.id}:${Buffer.from(req.originalUrl).toString("base64url")}`
    const cached = await getCachedJson(cacheKey)
    if (cached) {
      res.status(200).json(cached)
      return
    }

    // ✅ pass tags and q (search text) to your service
    const result = await notesService.listNotes(req.user.id, filters);
    await setCachedJson(cacheKey, { success: true, ...result })
    res.status(200).json({ success: true, ...result });
  } catch (error: any) {
    logger.error("List notes error:", error);
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch notes",
    });
  }
};

export const getNote = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    const note = await notesService.getNote(req.params.id, req.user.id)
    res.status(200).json({ success: true, note })
  } catch (error: any) {
    logger.error("Get note error:", error)
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to fetch note",
    })
  }
}

export const createNote = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    const note = await notesService.createNote(req.user.id, req.body)
    await invalidateUserNoteCache(req.user.id)
    res.status(201).json({ success: true, note })
  } catch (error: any) {
    logger.error("Create note error:", error)
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to create note",
    })
  }
}

export const updateNote = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    const note = await notesService.updateNote(req.params.id, req.user.id, req.body)
    await invalidateUserNoteCache(req.user.id)
    res.status(200).json({ success: true, note })
  } catch (error: any) {
    logger.error("Update note error:", error)
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to update note",
    })
  }
}

export const archiveNote = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    const note = await notesService.archiveNote(req.params.id, req.user.id, req.body.archived)
    await invalidateUserNoteCache(req.user.id)
    res.status(200).json({ success: true, note })
  } catch (error: any) {
    logger.error("Archive note error:", error)
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to archive note",
    })
  }
}

export const deleteNote = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    await notesService.deleteNote(req.params.id, req.user.id)
    await invalidateUserNoteCache(req.user.id)
    res.status(200).json({ success: true, message: "Note deleted" })
  } catch (error: any) {
    logger.error("Delete note error:", error)
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to delete note",
    })
  }
}

export const restoreNote = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    const note = await notesService.restoreNote(req.params.id, req.user.id)
    await invalidateUserNoteCache(req.user.id)
    res.status(200).json({ success: true, note })
  } catch (error: any) {
    logger.error("Restore note error:", error)
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to restore note",
    })
  }
}

export const setNotePinned = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    if (typeof req.body.pinned !== "boolean") {
      return res.status(400).json({ success: false, message: "Pinned must be a boolean" })
    }

    const note = await notesService.setNotePinned(req.params.id, req.user.id, req.body.pinned)
    await invalidateUserNoteCache(req.user.id)
    return res.status(200).json({ success: true, note })
  } catch (error: any) {
    logger.error("Update note pinned status error:", error)
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to update pinned status",
    })
  }
}

export const setNoteFavorite = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    if (typeof req.body.favorite !== "boolean") {
      return res.status(400).json({ success: false, message: "Favorite must be a boolean" })
    }

    const note = await notesService.setNoteFavorite(req.params.id, req.user.id, req.body.favorite)
    await invalidateUserNoteCache(req.user.id)
    return res.status(200).json({ success: true, note })
  } catch (error: any) {
    logger.error("Update note favorite status error:", error)
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to update favorite status",
    })
  }
}

export const duplicateNote = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" })
    }

    const note = await notesService.duplicateNote(req.params.id, req.user.id)
    await invalidateUserNoteCache(req.user.id)
    return res.status(201).json({ success: true, note })
  } catch (error: any) {
    logger.error("Duplicate note error:", error)
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to duplicate note",
    })
  }
}

export const setNotePin = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Not authenticated" })

    const { pinCode, enable } = req.body // enable: true/false
    const note = await notesService.setNotePin(req.params.id, req.user.id, pinCode, enable)
    const noteResponse = note.toObject()
    delete noteResponse.pinCode
    await invalidateUserNoteCache(req.user.id)

    res.status(200).json({ success: true, note: noteResponse })
  } catch (error: any) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Failed to update PIN",
    })
  }
}

export const unlockNote = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Not authenticated" })

    const { pinCode } = req.body
    const note = await notesService.unlockNote(req.params.id, req.user.id, pinCode)
    const noteResponse = note.toObject()
    delete noteResponse.pinCode

    res.status(200).json({ success: true, note: noteResponse })
  } catch (error: any) {
    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Incorrect PIN",
    })
  }
}

