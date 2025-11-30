import { Request, Response } from "express";
import { Note } from "../models/note.model";
import { getIO } from "../sockets/notes.socket";
import { createVersion } from "./version.controller";
import { Activity } from "../models/activity.model";
import { logger } from "../utils/logger";
import { contentPersistenceLogger } from "../utils/contentPersistenceLogger";

export const getNotes = async (req: any, res: Response) => {
  try {
    const { search, tags, isArchived } = req.query;
    
    // Convert user._id to ObjectId for proper comparison
    const userId = req.user._id;
    
    const baseQuery: any = {
      $or: [
        { owner: userId },
        { "collaborators.userId": userId }
      ],
    };
    
    console.log(`Fetching notes for user ${userId}, query:`, JSON.stringify(baseQuery));

    if (isArchived !== undefined && isArchived !== "" && isArchived !== "false") {
      baseQuery.isArchived = isArchived === "true" || isArchived === true;
    } else if (isArchived === undefined || isArchived === "" || isArchived === "false") {
      baseQuery.isArchived = { $ne: true }; // Default: show non-archived
    }

    if (tags && tags.length > 0) {
      const tagArray = Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',') : [tags];
      baseQuery.tags = { $in: tagArray.map((t: string) => t.trim()).filter(Boolean) };
    }

    let query = baseQuery;

    if (search && search.trim()) {
      // Combine base query with search
      query = {
        $and: [
          baseQuery,
          {
            $or: [
              { title: { $regex: search, $options: "i" } },
              { content: { $regex: search, $options: "i" } },
            ],
          },
        ],
      };
    }

    const notes = await Note.find(query).sort({ updatedAt: -1 });
    console.log(`Found ${notes.length} notes for user ${userId}`);
    res.json(notes);
  } catch (error: any) {
    console.error("Get notes error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getNote = async (req: any, res: Response) => {
  try {
    const noteId = req.params.id;
    const userId = req.user._id.toString();
    
    logger.info("Fetching note", { noteId, userId });
    
    const note = await Note.findOne({
      _id: noteId,
      $or: [
        { owner: req.user._id },
        { "collaborators.userId": req.user._id }
      ],
    });
    
    if (!note) {
      logger.warn("Note not found or access denied", { noteId, userId });
      return res.status(404).json({ message: "Note not found" });
    }

    const contentLength = note.content?.length || 0;
    const hasContent = !!(note.content && note.content !== "" && note.content !== "<p></p>" && note.content !== "<p><br></p>");
    
    logger.info("Note fetched successfully", {
      noteId,
      userId,
      contentLength,
      hasContent,
      title: note.title,
      contentPreview: note.content?.substring(0, 100),
    });

    // Log to content persistence logger
    contentPersistenceLogger.logLoad(
      noteId,
      userId,
      contentLength,
      hasContent,
      note.content?.substring(0, 100),
      { title: note.title }
    );

    // Log view activity
    await Activity.create({
      noteId: noteId,
      userId: req.user._id,
      type: "note_viewed",
      metadata: {},
    });

    res.json(note);
  } catch (error: any) {
    logger.error("Error fetching note", { error: error.message, stack: error.stack });
    res.status(500).json({ message: error.message });
  }
};

export const createNote = async (req: any, res: Response) => {
  try {
    const { title, content, tags, templateId } = req.body;
    
  const note = await Note.create({
      title: title || "Untitled",
      content: content || "",
    owner: req.user._id,
      tags: tags || [],
      templateId,
      lastEditedBy: req.user._id,
    });

    // Create initial version
    await createVersion(note._id.toString(), req.user._id.toString(), note.title || "", note.content || "");

    // Log activity
    await Activity.create({
      noteId: note._id,
      userId: req.user._id,
      type: "note_created",
      metadata: { title: note.title },
    });

    res.status(201).json(note);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// Auto-save debounce map
const saveTimeouts: Map<string, NodeJS.Timeout> = new Map();

export const updateNote = async (req: any, res: Response) => {
  try {
    const noteId = req.params.id;
    const userId = req.user._id.toString();
    const isManualSave = req.body.manualSave === true; // Check if this is a manual save
    const hasContentInRequest = !!(req.body.content && req.body.content !== "" && req.body.content !== "<p></p>" && req.body.content !== "<p><br></p>");
    const contentLengthInRequest = req.body.content?.length || 0;
    
    logger.info("Update note request received", {
      noteId,
      userId,
      isManualSave,
      hasContentInRequest,
      contentLengthInRequest,
      hasTitle: !!req.body.title,
      hasTags: !!req.body.tags,
      requestBody: {
        title: req.body.title,
        contentPreview: req.body.content?.substring(0, 100),
        tags: req.body.tags,
      },
    });
    
    // Check ownership or collaboration
    const existingNote = await Note.findOne({
      _id: noteId,
      $or: [
        { owner: req.user._id },
        { "collaborators.userId": req.user._id, "collaborators.permission": { $in: ["edit", "admin"] } }
      ],
    });
    
    if (!existingNote) {
      logger.warn("Note not found or access denied", { noteId, userId });
      contentPersistenceLogger.logError(noteId, userId, "UPDATE_NOTE", "Note not found or access denied");
      return res.status(404).json({ message: "Note not found or access denied" });
    }
    
    const existingContentLength = existingNote.content?.length || 0;
    logger.debug("Existing note content", {
      noteId,
      existingContentLength,
      existingContentPreview: existingNote.content?.substring(0, 100),
    });

    // Clear existing timeout for this note
    if (saveTimeouts.has(noteId)) {
      clearTimeout(saveTimeouts.get(noteId)!);
      logger.debug("Cleared existing auto-save timeout", { noteId, userId });
    }

    // Prepare update data
    const updateData: any = { updatedAt: new Date(), lastEditedBy: req.user._id };
    if (req.body.title !== undefined) updateData.title = req.body.title;
    
    // Only update content if it's provided and not just empty HTML tags
    if (req.body.content !== undefined && req.body.content !== null) {
      const contentStr = String(req.body.content);
      const isEmptyHtml = contentStr === "<p></p>" || contentStr === "<p><br></p>" || contentStr.trim() === "";
      
      if (!isEmptyHtml) {
        updateData.content = req.body.content;
        logger.debug(`Content will be updated for note ${noteId}, length: ${contentStr.length}`, { noteId, userId });
      } else {
        logger.debug(`Skipping content update for note ${noteId} - content is empty HTML`, { noteId, userId, contentStr });
      }
    }
    if (req.body.tags !== undefined) updateData.tags = req.body.tags;
    if (req.body.isArchived !== undefined) updateData.isArchived = req.body.isArchived;

    // If manual save, save immediately and skip debouncing
    if (isManualSave) {
      logger.info("Manual save - saving immediately", { noteId, userId });
      
      const updatedNote = await Note.findByIdAndUpdate(
        noteId,
        updateData,
        { new: true }
      );

      if (updatedNote) {
        const savedContentLength = updatedNote.content?.length || 0;
        const savedHasContent = !!(updatedNote.content && updatedNote.content !== "" && updatedNote.content !== "<p></p>" && updatedNote.content !== "<p><br></p>");
        
        logger.info("Manual save completed successfully", {
          noteId,
          userId,
          savedContentLength,
          savedContentPreview: updatedNote.content?.substring(0, 100),
          updateDataKeys: Object.keys(updateData),
        });

        // Create version snapshot
        if (updateData.content || updateData.title) {
          await createVersion(
            noteId,
            userId,
            updatedNote.title || "",
            updatedNote.content || ""
          );
          logger.debug("Version snapshot created", { noteId, userId });
        }

        // Emit socket event to notify other clients
        const io = getIO();
        if (io) {
          io.to(noteId).emit("note:saved", {
            noteId: updatedNote._id.toString(),
            content: updatedNote.content,
            title: updatedNote.title,
            updatedAt: updatedNote.updatedAt,
            userId: userId,
          });
          logger.debug("Socket event 'note:saved' emitted", { noteId, userId, contentLength: savedContentLength });
        }
        
        // Log to content persistence logger
        contentPersistenceLogger.logSave(
          noteId,
          userId,
          savedContentLength,
          savedHasContent,
          true,
          updatedNote.content?.substring(0, 100),
          undefined,
          { type: "manual", immediate: true }
        );

        return res.json(updatedNote);
      } else {
        logger.error("Manual save failed - note not found after update", { noteId, userId });
        contentPersistenceLogger.logError(noteId, userId, "MANUAL_SAVE", "Note not found after update");
        return res.status(404).json({ message: "Note not found after update" });
      }
    }

    // For auto-save, use debouncing
    const timeout = setTimeout(async () => {
      try {
        logger.info("Auto-save triggered (debounced)", { noteId, userId });
        
        const debouncedUpdateData: any = { updatedAt: new Date(), lastEditedBy: req.user._id };
        if (req.body.title !== undefined) debouncedUpdateData.title = req.body.title;
        
        // Allow saving content if it's provided and not just empty HTML tags
        if (req.body.content !== undefined && req.body.content !== null && req.body.content !== "") {
          const contentStr = String(req.body.content);
          const isEmptyHtml = contentStr === "<p></p>" || contentStr === "<p><br></p>" || contentStr.trim() === "";
          
          if (!isEmptyHtml) {
            debouncedUpdateData.content = req.body.content;
            logger.info("Auto-saving content to database", {
              noteId,
              userId,
              contentLength: contentStr.length,
              contentPreview: contentStr.substring(0, 100),
            });
          } else {
            logger.debug("Skipping auto-save - content is empty HTML", { noteId, userId, contentStr });
          }
        }
        
        if (req.body.tags !== undefined) debouncedUpdateData.tags = req.body.tags;
        if (req.body.isArchived !== undefined) debouncedUpdateData.isArchived = req.body.isArchived;
        
        const updatedNote = await Note.findByIdAndUpdate(
          noteId,
          debouncedUpdateData,
          { new: true }
        );

        if (updatedNote) {
          const savedContentLength = updatedNote.content?.length || 0;
          const savedHasContent = !!(updatedNote.content && updatedNote.content !== "" && updatedNote.content !== "<p></p>" && updatedNote.content !== "<p><br></p>");
          
          logger.info("Auto-save completed successfully", {
            noteId,
            userId,
            savedContentLength,
            savedContentPreview: updatedNote.content?.substring(0, 100),
            updateDataKeys: Object.keys(debouncedUpdateData),
          });

          // Log successful save to content persistence logger
          contentPersistenceLogger.logSave(
            noteId,
            userId,
            savedContentLength,
            savedHasContent,
            true,
            updatedNote.content?.substring(0, 100),
            undefined,
            { type: "auto-save", completed: true, updateDataKeys: Object.keys(debouncedUpdateData) }
          );

          // Create version snapshot
          if (debouncedUpdateData.content || debouncedUpdateData.title) {
            await createVersion(
              noteId,
              userId,
              updatedNote.title || "",
              updatedNote.content || ""
            );
            logger.debug("Version snapshot created", { noteId, userId });
          }

          // Emit socket event to notify other clients
          const io = getIO();
          if (io) {
            io.to(noteId).emit("note:saved", {
              noteId: updatedNote._id.toString(),
              content: updatedNote.content,
              title: updatedNote.title,
              updatedAt: updatedNote.updatedAt,
              userId: userId,
            });
            logger.debug("Socket event 'note:saved' emitted", { noteId, userId, contentLength: savedContentLength });
          }
        } else {
          logger.error("Auto-save failed - note not found after update", { noteId, userId });
          contentPersistenceLogger.logError(noteId, userId, "AUTO_SAVE", "Note not found after update");
        }
      } catch (error: any) {
        logger.error("Auto-save error", {
          noteId,
          userId,
          error: error.message,
          stack: error.stack,
        });
        contentPersistenceLogger.logError(noteId, userId, "AUTO_SAVE", error.message, { stack: error.stack });
      }
      saveTimeouts.delete(noteId);
    }, 1000);

    saveTimeouts.set(noteId, timeout);

    // For auto-save, return immediately with current data (before debounce completes)
    const note = await Note.findByIdAndUpdate(
      noteId,
      updateData,
      { new: true }
    );

    if (note) {
      const savedContentLength = note.content?.length || 0;
      logger.info("Update request processed (auto-save will complete in background)", {
        noteId,
        userId,
        savedContentLength,
        savedContentPreview: note.content?.substring(0, 100),
        updateDataKeys: Object.keys(updateData),
      });

      // Emit real-time update
      const io = getIO();
      if (io && updateData.content) {
        io.to(noteId).emit("note:updated", {
          noteId: note._id.toString(),
          content: note.content,
          title: note.title,
          userId: userId,
        });
        logger.debug("Socket event 'note:updated' emitted", { noteId, userId, contentLength: savedContentLength });
      }
    } else {
      logger.error("Update failed - note not found", { noteId, userId });
      contentPersistenceLogger.logError(noteId, userId, "UPDATE_NOTE", "Note not found after update");
      return res.status(404).json({ message: "Note not found after update" });
    }

    // Return the updated note
    res.json(note);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteNote = async (req: any, res: Response) => {
  try {
    // Only owner can delete
    const note = await Note.findOne({ _id: req.params.id, owner: req.user._id });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

  await Note.findByIdAndDelete(req.params.id);
    
    // Log activity
    await Activity.create({
      noteId: req.params.id,
      userId: req.user._id,
      type: "note_deleted",
      metadata: { title: note.title },
    });
    
    // Emit deletion event
    const io = getIO();
    if (io) {
      io.to(req.params.id).emit("note:deleted", { noteId: req.params.id });
    }

  res.json({ message: "Deleted" });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
