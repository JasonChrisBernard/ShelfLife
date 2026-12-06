import mongoose from "mongoose";
import { createHash } from "node:crypto";
import Food from "../models/Food.js";
import CatalogueProduct from "../models/CatalogueProduct.js";
import FoodRegistration from "../models/FoodRegistration.js";
import { validateRegistrationInput, registrationError } from "../utils/registrationInput.js";

const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === "object"
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
const hash = value => createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
export async function supportsTransactions() {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  return Boolean(hello.setName || hello.msg === "isdbgrid");
}
export async function ensureRegistrationIndexes() {
  await Promise.all([Food.createIndexes(), FoodRegistration.createIndexes()]);
}

export function createFoodRegistrationService({ afterCatalogue = async () => {}, afterPantry = async () => {}, transactions = supportsTransactions } = {}) {
  return async function registerFood(userId, key, body) {
    if (!userId) throw registrationError("Sign in to register food.", 401);
    if (typeof key !== "string" || !/^[A-Za-z0-9_-]{16,128}$/.test(key)) throw registrationError("A valid registration key is required.");
    const input = validateRegistrationInput(body);
    const requestHash = hash(input);
    let receipt;
    try {
      receipt = await FoodRegistration.findOneAndUpdate({ userId, key }, { $setOnInsert: {
        userId, key, requestHash, foodId: new mongoose.Types.ObjectId(), status: "pending",
      } }, { upsert: true, returnDocument: "after", runValidators: true });
    } catch (error) {
      if (error.code !== 11000) throw error;
      receipt = await FoodRegistration.findOne({ userId, key });
    }
    if (receipt.requestHash !== requestHash) throw registrationError("This registration key was already used for different details. Retry the original registration.", 409);
    if (receipt.status === "completed") {
      // Recover a crash between recording the receipt and publishing a standalone write.
      await Food.updateOne({ _id: receipt.foodId, userId, registrationStatus: "pending" }, { $set: { registrationStatus: "registered" } });
      return { food: receipt.result, replayed: true };
    }

    const persist = async session => {
      const options = session ? { session } : {};
      const filter = input.gtin ? { ownerId: userId, gtin: input.gtin } : { ownerId: userId, identityKey: hash([
        input.name.toLowerCase(), input.brand.toLowerCase(), input.foodType, input.packageSize.toLowerCase(),
      ]) };
      let catalogue;
      try {
        catalogue = await CatalogueProduct.findOneAndUpdate(filter, { $setOnInsert: {
          ...filter, productName: input.name, brand: input.brand, category: input.category,
          barcode: input.barcode, foodType: input.foodType, packageSize: input.packageSize, source: input.recognitionSource,
        } }, { ...options, upsert: true, returnDocument: "after", runValidators: true });
      } catch (error) {
        // Standalone concurrent upserts may race; the unique index selects the winner.
        if (error.code !== 11000 || session) throw error;
        catalogue = await CatalogueProduct.findOne(filter);
      }
      await afterCatalogue({ userId, key });
      let food;
      try {
        food = await Food.findOneAndUpdate({ _id: receipt.foodId, userId }, { $setOnInsert: {
          ...input, userId, registrationKey: key, registrationStatus: "pending", catalogueProductId: catalogue._id, purchaseDate: receipt.createdAt,
        } }, { ...options, upsert: true, returnDocument: "after", runValidators: true });
      } catch (error) {
        if (error.code !== 11000 || session) throw error;
        food = await Food.findOne({ userId, registrationKey: key });
      }
      await afterPantry({ userId, key });
      const result = { ...food.toObject(), registrationStatus: "registered" };
      await FoodRegistration.updateOne({ _id: receipt._id }, { $set: { status: "completed", result } }, options);
      await Food.updateOne({ _id: receipt.foodId, userId }, { $set: { registrationStatus: "registered" } }, options);
      return { food: result, replayed: false };
    };
    if (await transactions()) {
      return mongoose.connection.transaction(session => persist(session));
    }
    // Standalone MongoDB: deterministic catalogue + food IDs and a durable receipt
    // make retries complete any partial write without creating another batch.
    return persist();
  };
}
export const registerFood = createFoodRegistrationService();
