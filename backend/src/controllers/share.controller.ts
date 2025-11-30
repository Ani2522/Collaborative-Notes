import { Request, Response } from "express";
import * as crypto from "crypto";
import { Share } from "../models/share.model";
import { Note } from "../models/note.model";
import { Activity } from "../models/activity.model";
import bcrypt from "bcrypt";

export const createShare = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { permission, expiresInDays, password, isPublic, sharedWithEmail } = req.body;

    const note = await Note.findOne({ _id: id, owner: req.user._id });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) : null;
    const hashedPassword = password ? await bcrypt.hash(password, 10) : null;

    const shareData: any = {
      noteId: id,
      sharedBy: req.user._id,
      token,
      permission: permission || "view",
      expiresAt,
      isPublic: isPublic || false,
      password: hashedPassword,
    };

    // If sharedWithEmail is provided, find user and add to collaborators
    if (sharedWithEmail) {
      const { User } = await import("../models/user.model");
      const sharedWithUser = await User.findOne({ email: sharedWithEmail });
      if (sharedWithUser) {
        shareData.sharedWith = sharedWithUser._id;
        
        // Check if collaborator already exists
        const existingCollaborator = note.collaborators.find(
          (c: any) => c.userId && c.userId.toString() === sharedWithUser._id.toString()
        );
        
        if (!existingCollaborator) {
          // Add to note collaborators
          note.collaborators.push({
            userId: sharedWithUser._id,
            permission: permission || "view",
          });
          await note.save();
          console.log(`Added collaborator ${sharedWithEmail} to note ${id}`);
        } else {
          // Update permission if already exists
          existingCollaborator.permission = permission || "view";
          await note.save();
          console.log(`Updated collaborator ${sharedWithEmail} permission to ${permission || "view"}`);
        }
      } else {
        console.warn(`User with email ${sharedWithEmail} not found`);
      }
    }

    const share = await Share.create(shareData);

    // Log activity
    await Activity.create({
      noteId: id,
      userId: req.user._id,
      type: "note_shared",
      metadata: { shareId: (share as any)._id?.toString(), permission, isPublic },
    });

    res.json(share);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getShares = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const note = await Note.findOne({ _id: id, owner: req.user._id });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    const shares = await Share.find({ noteId: id })
      .populate("sharedBy", "name email")
      .populate("sharedWith", "name email");

    res.json(shares);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getSharedNote = async (req: any, res: Response) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const share = await Share.findOne({ token }).populate("noteId");
    if (!share) {
      return res.status(404).json({ message: "Share not found" });
    }

    // Check expiration
    if (share.expiresAt && share.expiresAt < new Date()) {
      return res.status(410).json({ message: "Share link has expired" });
    }

    // Check password
    if (share.password) {
      if (!password) {
        return res.status(401).json({ message: "Password required", requiresPassword: true });
      }
      const isValid = await bcrypt.compare(password, share.password);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid password" });
      }
    }

    // Check if user has access
    if (!share.isPublic && share.sharedWith && share.sharedWith.toString() !== req.user?._id?.toString()) {
      return res.status(403).json({ message: "Access denied" });
    }

    const note = await Note.findById(share.noteId);
    res.json({ note, share });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateShare = async (req: any, res: Response) => {
  try {
    const { shareId } = req.params;
    const { permission, expiresInDays, password } = req.body;

    const share = await Share.findById(shareId).populate("sharedBy");
    if (!share || share.sharedBy._id.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: "Share not found" });
    }

    if (permission) share.permission = permission;
    if (expiresInDays !== undefined) {
      share.expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) : null;
    }
    if (password !== undefined) {
      share.password = password ? await bcrypt.hash(password, 10) : null;
    }

    await share.save();
    res.json(share);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteShare = async (req: any, res: Response) => {
  try {
    const { shareId } = req.params;
    const share = await Share.findById(shareId).populate("sharedBy");
    if (!share || share.sharedBy._id.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: "Share not found" });
    }

    await Share.findByIdAndDelete(shareId);
    res.json({ message: "Share deleted" });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

