import { Request, Response } from "express";
import { Activity } from "../models/activity.model";
import { Note } from "../models/note.model";

export const getActivities = async (req: any, res: Response) => {
  try {
    const { noteId, limit = 50 } = req.query;

    let query: any = {};
    if (noteId) {
      const note = await Note.findById(noteId);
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

      query.noteId = noteId;
    } else {
      // Get user's notes
      const userNotes = await Note.find({
        $or: [{ owner: req.user._id }, { "collaborators.userId": req.user._id }],
      }).select("_id");

      query.noteId = { $in: userNotes.map((n) => n._id) };
    }

    const activities = await Activity.find(query)
      .populate("userId", "name email")
      .populate("noteId", "title")
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json(activities);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

