import mongoose from "mongoose";

const availabilitySchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    timezone: { type: String, default: "Asia/Karachi" },
    slots: [
      {
        day: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        enabled: { type: Boolean, default: true }
      }
    ]
  },
  { timestamps: true }
);

export default mongoose.model("Availability", availabilitySchema);