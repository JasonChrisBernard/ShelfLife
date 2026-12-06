import mongoose from "mongoose";

const schema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  gtin: { type: String, match: /^\d{14}$/ },
  identityKey: String,
  barcode: { type: String, default: "" },
  foodType: { type: String, enum: ["packaged", "unpackaged"], default: "packaged" },
  productName: { type: String, required: true, trim: true, maxlength: 200 },
  brand: { type: String, default: "", maxlength: 120 },
  category: { type: String, default: "", maxlength: 200 },
  packageSize: { type: String, default: "", maxlength: 80 },
  source: { type: String, maxlength: 500, default: "manual" },
}, { timestamps: true, collection: "shelflife_catalogue_products", bufferCommands: false });

schema.index({ ownerId: 1, gtin: 1 }, { name: "owner_gtin_present_unique", unique: true, partialFilterExpression: { gtin: { $type: "string" } } });
schema.index({ ownerId: 1, identityKey: 1 }, { unique: true, partialFilterExpression: { identityKey: { $type: "string" } } });
export default mongoose.model("CatalogueProduct", schema);
