import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  productName: String, brand: String, category: String, packageSize: String,
  source: { type: String, enum: ["Open Food Facts"] },
  sourceUrl: String, license: String,
}, { _id: false });
const schema = new mongoose.Schema({
  gtin: { type: String, required: true, match: /^\d{14}$/ },
  environment: { type: String, enum: ["production", "staging"], required: true },
  found: { type: Boolean, required: true },
  product: { type: productSchema, default: null },
  expiresAt: { type: Date, required: true },
}, { timestamps: true, collection: "shelflife_off_cache", bufferCommands: false });

schema.index({ environment: 1, gtin: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.model("OpenFoodFactsCache", schema);
