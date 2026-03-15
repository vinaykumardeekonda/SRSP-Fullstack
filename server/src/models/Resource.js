// src/models/Resource.js
import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    subject: { type: String, required: true },
    type: {
      type: String,
      enum: ["assignment", "notes", "old_question_paper", "important_questions", "others"],
      required: true,
    },

    file: { type: String, required: true }, // store uploaded file path or name

    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },

    downloads: { type: Number, default: 0 },
    ratings: { type: Array, default: [] },
    comments: { type: Array, default: [] },
  },
  { timestamps: true }
);

export default mongoose.model("Resource", resourceSchema);
