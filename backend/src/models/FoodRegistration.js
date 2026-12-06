import mongoose from "mongoose";

// Durable receipts prevent a late retry from recreating food already consumed or deleted.
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  key: { type: String, required: true },
  requestHash: { type: String, required: true },
  foodId: { type: mongoose.Schema.Types.ObjectId, required: true },
  status: { type: String, enum: ["pending", "completed"], default: "pending" },
  result: mongoose.Schema.Types.Mixed,
}, { timestamps: true, collection: "shelflife_food_registrations" });
schema.index({ userId: 1, key: 1 }, { unique: true });
export default mongoose.model("FoodRegistration", schema);
