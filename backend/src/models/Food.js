import mongoose from "mongoose";

const foodSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0,
    },

    category: {
      type: String,
      default: "",
      trim: true,
    },

    storageLocation: {
      type: String,
      required: true,
      trim: true,
    },

    purchaseDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    manufacturingDate: {
      type: Date,
      default: null,
    },

    expiryDate: {
      type: Date,
      default: null,
    },

    catalogueProductId: { type: mongoose.Schema.Types.ObjectId, ref: "CatalogueProduct" },
    registrationKey: String,
    registrationStatus: { type: String, enum: ["pending", "registered"], default: "registered" },
    brand: { type: String, default: "" },
    foodType: { type: String, enum: ["packaged", "unpackaged"] },
    barcode: { type: String, default: "" },
    packageSize: { type: String, default: "" },
    weight: { type: Number, default: null },
    measurementUnit: { type: String, default: null },
    recognitionSource: String,
    provenance: mongoose.Schema.Types.Mixed,
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

foodSchema.index({ userId: 1, registrationKey: 1 }, { unique: true, partialFilterExpression: { registrationKey: { $type: "string" } } });
foodSchema.pre("validate", function () {
  if (this.manufacturingDate && this.expiryDate && this.manufacturingDate >= this.expiryDate) {
    this.invalidate("expiryDate", "Expiry date must be after the manufacturing date.");
  }
});

const Food = mongoose.model("Food", foodSchema);

export default Food;
