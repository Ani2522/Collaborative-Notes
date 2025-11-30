import { Request, Response } from "express";
import { NoteVersion } from "../models/noteVersion.model";
import { Note } from "../models/note.model";
import { Activity } from "../models/activity.model";

export const getVersions = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const note = await Note.findOne({ _id: id, owner: req.user._id });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const versions = await NoteVersion.find({ noteId: id })
      .sort({ versionNumber: -1 })
      .populate("createdBy", "name email")
      .limit(50);

    res.json(versions);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getVersion = async (req: any, res: Response) => {
  try {
    const { id, versionId } = req.params;
    const note = await Note.findOne({ _id: id, owner: req.user._id });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const version = await NoteVersion.findOne({ _id: versionId, noteId: id }).populate("createdBy", "name email");
    if (!version) {
      return res.status(404).json({ message: "Version not found" });
    }

    res.json(version);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const restoreVersion = async (req: any, res: Response) => {
  try {
    const { id, versionId } = req.params;
    const note = await Note.findOne({ _id: id, owner: req.user._id });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const version = await NoteVersion.findOne({ _id: versionId, noteId: id });
    if (!version) {
      return res.status(404).json({ message: "Version not found" });
    }

    // Create new version before restoring
    const newVersion = await NoteVersion.create({
      noteId: id,
      title: note.title,
      content: note.content,
      createdBy: req.user._id,
      versionNumber: note.versionCount + 1,
    });

    // Restore note content
    note.title = version.title;
    note.content = version.content;
    note.lastEditedBy = req.user._id;
    note.versionCount = newVersion.versionNumber;
    await note.save();

    // Log activity
    await Activity.create({
      noteId: id,
      userId: req.user._id,
      type: "note_updated",
      metadata: { action: "restored_version", versionId: versionId },
    });

    res.json({ note, restoredVersion: version });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createVersion = async (noteId: string, userId: string, title: string, content: string) => {
  try {
    const note = await Note.findById(noteId);
    if (!note) return null;

    const versionNumber = note.versionCount + 1;
    const version = await NoteVersion.create({
      noteId,
      title,
      content,
      createdBy: userId,
      versionNumber,
    });

    note.versionCount = versionNumber;
    await note.save();

    return version;
  } catch (error) {
    console.error("Error creating version:", error);
    return null;
  }
};

