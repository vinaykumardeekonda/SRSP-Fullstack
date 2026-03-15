import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String },
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true }, // bcrypt hashed
    role: { type: String, enum: ["user", "admin"], default: "user" },
    alias: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
