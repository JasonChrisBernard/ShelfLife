import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import Food from "../src/models/Food.js";
import CatalogueProduct from "../src/models/CatalogueProduct.js";
import { ensureCatalogueIndexes } from "../src/routes/productCatalogueRoutes.js";
import { createFoodRegistrationService, registerFood, ensureRegistrationIndexes } from "../src/services/foodRegistrationService.js";
let replica;
const data = { name: "Ginger", quantity: 1, category: "", foodType: "unpackaged", storageLocation: "Pantry" };
const owner = () => new mongoose.Types.ObjectId().toString();
before(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" }, instanceOpts: [{ ip: "127.0.0.1" }] });
  assert.match(replica.getUri(), /^mongodb:\/\/127\.0\.0\.1:/); await mongoose.connect(replica.getUri());
  await CatalogueProduct.collection.createIndex({ ownerId: 1, gtin: 1 }, { unique: true, name: "ownerId_1_gtin_1" });
  await ensureCatalogueIndexes(); await ensureRegistrationIndexes();
}, { timeout: 180000 });
after(async () => { await mongoose.disconnect(); await replica?.stop(); });
test("G21 legacy catalogue index migration preserves barcode uniqueness and supports multiple foods without barcodes", async () => {
  const indexes = await CatalogueProduct.collection.indexes(); assert.ok(!indexes.some(index => index.name === "ownerId_1_gtin_1"));
  assert.ok(indexes.some(index => index.name === "owner_gtin_present_unique" && index.unique));
  const userId = owner(); await registerFood(userId, randomUUID(), data); await registerFood(userId, randomUUID(), { ...data, name: "Onion" });
  assert.equal(await CatalogueProduct.countDocuments({ ownerId: userId }), 2);
  await CatalogueProduct.create({ ownerId: userId, gtin: "04792109000024", productName: "Samaposha" });
  await assert.rejects(CatalogueProduct.create({ ownerId: userId, gtin: "04792109000024", productName: "Duplicate" }), error => error.code === 11000);
});
test("G26 replica-set transaction rolls back catalogue and pantry then retry succeeds", async () => {
  const userId = owner(), key = randomUUID(); let fail = true;
  const register = createFoodRegistrationService({ afterPantry: async () => { if (fail) throw new Error("Injected transaction interruption"); } });
  await assert.rejects(register(userId, key, data), /interruption/);
  assert.equal(await Food.countDocuments({ userId }), 0); assert.equal(await CatalogueProduct.countDocuments({ ownerId: userId }), 0);
  fail = false; await register(userId, key, data);
  assert.equal(await Food.countDocuments({ userId }), 1); assert.equal(await CatalogueProduct.countDocuments({ ownerId: userId }), 1);
});
test("G23 transaction concurrency and late retries remain idempotent", async () => {
  const userId = owner(), key = randomUUID();
  const results = await Promise.all(Array.from({ length: 3 }, () => registerFood(userId, key, data)));
  assert.equal(new Set(results.map(result => result.food._id.toString())).size, 1); assert.equal(await Food.countDocuments({ userId }), 1);
  assert.equal((await registerFood(userId, key, data)).replayed, true);
});
