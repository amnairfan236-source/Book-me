import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    businessName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["owner", "admin"], default: "owner" },
    slug: { type: String, unique: true, sparse: true },
    bio: { type: String, default: "" },
    upiId: { type: String, default: "", trim: true },
    googleTokens: { type: Object, default: null },
    balance: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);