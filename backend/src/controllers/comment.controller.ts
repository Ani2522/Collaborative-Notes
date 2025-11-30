import { Request, Response } from "express";
import { Comment } from "../models/comment.model";
import { Note } from "../models/note.model";
import { Activity } from "../models/activity.model";
import { getIO } from "../sockets/notes.socket";

export const getComments = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const note = await Note.findById(id);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    // Check access
    const hasAccess =
      note.owner.toString() === req.user._id.toString() ||
      note.collaborators.some((c) => c.userId && c.userId.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }

    const comments = await Comment.find({ noteId: id })
      .populate("author", "name email")
      .populate("resolvedBy", "name email")
      .sort({ createdAt: 1 });

    res.json(comments);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createComment = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { content, parentCommentId, selection } = req.body;

    const note = await Note.findById(id);
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    // Check access
    const hasAccess =
      note.owner.toString() === req.user._id.toString() ||
      note.collaborators.some((c) => c.userId && c.userId.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }

    const comment = await Comment.create({
      noteId: id,
      content,
      author: req.user._id,
      parentCommentId,
      selection,
    });

    const populatedComment = await Comment.findById(comment._id).populate("author", "name email");

    // Log activity
    await Activity.create({
      noteId: id,
      userId: req.user._id,
      type: "comment_added",
      metadata: { commentId: comment._id },
    });

    // Emit socket event
    const io = getIO();
    if (io) {
      io.to(id).emit("comment:created", populatedComment);
    }

    res.status(201).json(populatedComment);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateComment = async (req: any, res: Response) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    const comment = await Comment.findById(commentId);
    if (!comment || comment.author.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: "Comment not found" });
    }

    comment.content = content;
    await comment.save();

    const populatedComment = await Comment.findById(comment._id).populate("author", "name email");

    const io = getIO();
    if (io) {
      io.to(comment.noteId.toString()).emit("comment:updated", populatedComment);
    }

    res.json(populatedComment);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const resolveComment = async (req: any, res: Response) => {
  try {
    const { commentId } = req.params;
    const comment = await Comment.findById(commentId).populate("noteId");

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const note = comment.noteId as any;
    const hasAccess =
      note.owner.toString() === req.user._id.toString() ||
      note.collaborators.some((c: any) => c.userId && c.userId.toString() === req.user._id.toString() && c.permission !== "view");

    if (!hasAccess) {
      return res.status(403).json({ message: "Access denied" });
    }

    comment.resolved = !comment.resolved;
    comment.resolvedBy = comment.resolved ? req.user._id : undefined;
    comment.resolvedAt = comment.resolved ? new Date() : undefined;
    await comment.save();

    const populatedComment = await Comment.findById(comment._id)
      .populate("author", "name email")
      .populate("resolvedBy", "name email");

    // Log activity
    await Activity.create({
      noteId: comment.noteId.toString(),
      userId: req.user._id,
      type: "comment_resolved",
      metadata: { commentId: comment._id, resolved: comment.resolved },
    });

    const io = getIO();
    if (io) {
      io.to(comment.noteId.toString()).emit("comment:resolved", populatedComment);
    }

    res.json(populatedComment);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteComment = async (req: any, res: Response) => {
  try {
    const { commentId } = req.params;
    const comment = await Comment.findById(commentId);

    if (!comment || comment.author.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: "Comment not found" });
    }

    await Comment.findByIdAndDelete(commentId);

    const io = getIO();
    if (io) {
      io.to(comment.noteId.toString()).emit("comment:deleted", { commentId });
    }

    res.json({ message: "Comment deleted" });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

