import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    noteId: { type: mongoose.Schema.Types.ObjectId, ref: "Note" },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: [
        "note_created",
        "note_updated",
        "note_deleted",
        "note_shared",
        "note_viewed",
        "comment_added",
        "comment_resolved",
        "user_joined",
        "user_left",
      ],
      required: true,
    },
    metadata: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

activitySchema.index({ noteId: 1, createdAt: -1 });
activitySchema.index({ userId: 1, createdAt: -1 });

export const Activity = mongoose.model("Activity", activitySchema);

