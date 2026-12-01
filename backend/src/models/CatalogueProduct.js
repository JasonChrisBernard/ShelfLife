import mongoose from "mongoose";

const schema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  gtin: { type: String, required: true, match: /^\d{14}$/ },
  productName: { type: String, required: true, trim: true, maxlength: 200 },
  brand: { type: String, default: "", maxlength: 120 },
  category: { type: String, default: "", maxlength: 200 },
  packageSize: { type: String, default: "", maxlength: 80 },
  source: { type: String, enum: ["manual"], default: "manual" },
}, { timestamps: true, collection: "shelflife_catalogue_products", bufferCommands: false });

schema.index({ ownerId: 1, gtin: 1 }, { unique: true });
export default mongoose.model("CatalogueProduct", schema);
