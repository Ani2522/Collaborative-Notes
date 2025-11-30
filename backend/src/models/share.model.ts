import mongoose from "mongoose";

const shareSchema = new mongoose.Schema(
  {
    noteId: { type: mongoose.Schema.Types.ObjectId, ref: "Note", required: true },
    sharedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    sharedWith: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // null for public links
    token: { type: String, unique: true, sparse: true },
    permission: {
      type: String,
      enum: ["view", "edit", "admin"],
      default: "view",
    },
    expiresAt: Date,
    isPublic: { type: Boolean, default: false },
    password: String, // hashed password for protected shares
  },
  { timestamps: true }
);

shareSchema.index({ noteId: 1 });
shareSchema.index({ token: 1 });
shareSchema.index({ sharedWith: 1 });

export const Share = mongoose.model("Share", shareSchema);

