import mongoose from "mongoose";

const noteVersionSchema = new mongoose.Schema(
  {
    noteId: { type: mongoose.Schema.Types.ObjectId, ref: "Note", required: true },
    title: String,
    content: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    versionNumber: { type: Number, required: true },
  },
  { timestamps: true }
);

noteVersionSchema.index({ noteId: 1, versionNumber: -1 });

export const NoteVersion = mongoose.model("NoteVersion", noteVersionSchema);

