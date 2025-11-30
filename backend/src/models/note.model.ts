import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    title: String,
    content: String,
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    tags: [{ type: String }],
    isPublic: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false },
    templateId: { type: mongoose.Schema.Types.ObjectId, ref: "Template" },
    collaborators: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        permission: { type: String, enum: ["view", "edit", "admin"], default: "edit" },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    lastEditedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    versionCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

noteSchema.index({ owner: 1, createdAt: -1 });
noteSchema.index({ tags: 1 });
noteSchema.index({ "collaborators.userId": 1 });
noteSchema.index({ isArchived: 1 });

export const Note = mongoose.model("Note", noteSchema);
