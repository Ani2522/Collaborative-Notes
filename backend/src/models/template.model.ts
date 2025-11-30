import mongoose from "mongoose";

const templateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: String,
    content: { type: String, required: true },
    category: { type: String, enum: ["meeting", "todo", "journal", "project", "custom"], default: "custom" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isPublic: { type: Boolean, default: false },
    usageCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Template = mongoose.model("Template", templateSchema);

