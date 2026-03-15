import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema(
  {
    action: { type: String },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    details: { type: String },
    targetResource: { type: mongoose.Schema.Types.ObjectId, ref: "Resource" },
  },
  { timestamps: true }
);

export default mongoose.model("ActivityLog", activityLogSchema);
