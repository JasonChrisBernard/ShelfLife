import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import express from "express";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import foodRoutes from "../src/routes/foodRoutes.js";
import Food from "../src/models/Food.js";
import CatalogueProduct from "../src/models/CatalogueProduct.js";
import FoodRegistration from "../src/models/FoodRegistration.js";
import FoodHistory from "../src/models/FoodHistory.js";
import { ensureCatalogueIndexes } from "../src/routes/productCatalogueRoutes.js";
import { createFoodRegistrationService, ensureRegistrationIndexes, registerFood } from "../src/services/foodRegistrationService.js";

let mongo, server, baseURL;
const user = () => new mongoose.Types.ObjectId().toString();
const input = (extra = {}) => ({ name: "Samaposha", brand: "CBL", category: "Breakfast cereals", foodType: "packaged", barcode: "4792109000024",
  packageSize: "200g", quantity: 3, storageLocation: "Pantry", manufacturingDate: "2026-11-11", expiryDate: "2099-07-11",
  recognitionSource: "Gemini Vision AI, Open Food Facts", provenance: { product: { productName: "Samaposha", source: "Gemini Vision AI" }, edits: { category: "Breakfast cereals" } }, ...extra });
before(async () => {
  mongo = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1", dbName: "shelflife_registration_qa" } });
  assert.match(mongo.getUri(), /^mongodb:\/\/127\.0\.0\.1:/);
  await mongoose.connect(mongo.getUri());
  await ensureCatalogueIndexes(); await ensureRegistrationIndexes();
  const app = express(); app.use(express.json());
  app.use((req, res, next) => { req.session = { userId: req.get("x-test-user") }; next(); });
  app.use("/api/foods", foodRoutes);
  server = app.listen(0, "127.0.0.1"); await once(server, "listening"); baseURL = `http://127.0.0.1:${server.address().port}`;
}, { timeout: 180000 });
after(async () => { if (server) await new Promise(resolve => server.close(resolve)); await mongoose.disconnect(); await mongo?.stop(); });
async function request(path, owner, body, key = randomUUID(), method = "POST") {
  const res = await fetch(baseURL + path, { method, headers: { "Content-Type": "application/json", "Idempotency-Key": key, ...(owner ? { "x-test-user": owner } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json() };
}
test("G20/G21/G22 final API registration persists pantry and reusable catalogue relationship", async () => {
  const owner = user(); const res = await request("/api/foods/register", owner, input()); assert.equal(res.status, 201, JSON.stringify(res.data));
  const food = await Food.findById(res.data.food._id).lean(); const product = await CatalogueProduct.findById(food.catalogueProductId).lean();
  assert.equal(food.userId.toString(), owner); assert.equal(food.quantity, 3); assert.equal(food.barcode, "4792109000024");
  assert.equal(product.ownerId.toString(), owner); assert.equal(product.productName, "Samaposha"); assert.equal(product.packageSize, "200g");
  assert.equal(product.quantity, undefined); assert.equal(product.expiryDate, undefined);
});
test("G19 backend rejects invalid final details before any writes", async () => {
  const owner = user();
  for (const patch of [{ name: " " }, { quantity: 0 }, { quantity: "letters" }, { quantity: 1.5 }, { storageLocation: "Desk" },
    { expiryDate: "2027-02-30" }, { manufacturingDate: "2100-01-01" }, { foodType: "unknown" }, { barcode: "123" }, { weight: -2, measurementUnit: "g" }]) {
    const res = await request("/api/foods/register", owner, input(patch)); assert.equal(res.status, 400, JSON.stringify(patch));
  }
  assert.equal(await Food.countDocuments({ userId: owner }), 0); assert.equal(await CatalogueProduct.countDocuments({ ownerId: owner }), 0);
});
test("G23 concurrent duplicate requests and response-loss retry create one batch", async () => {
  const owner = user(), key = randomUUID();
  const results = await Promise.all(Array.from({ length: 5 }, () => request("/api/foods/register", owner, input(), key)));
  for (const result of results) assert.ok([200, 201].includes(result.status), JSON.stringify(result));
  assert.equal(new Set(results.map(result => result.data.food._id)).size, 1);
  assert.equal(await Food.countDocuments({ userId: owner }), 1); assert.equal(await CatalogueProduct.countDocuments({ ownerId: owner }), 1);
  assert.equal((await request("/api/foods/register", owner, input(), key)).data.replayed, true);
  assert.equal((await request("/api/foods/register", owner, input({ quantity: 4 }), key)).status, 409);
});
test("G23 separate batches reuse catalogue without combining dates or quantities", async () => {
  const owner = user(); const a = await registerFood(owner, randomUUID(), input());
  const b = await registerFood(owner, randomUUID(), input({ quantity: 1, expiryDate: "2098-01-01" }));
  assert.notEqual(a.food._id.toString(), b.food._id.toString()); assert.equal(a.food.catalogueProductId.toString(), b.food.catalogueProductId.toString());
  assert.equal(await Food.countDocuments({ userId: owner }), 2); assert.equal(a.food.quantity, 3); assert.equal(b.food.quantity, 1);
});
test("G24/G30 full persistence retains manual corrections and original recognition evidence", async () => {
  const owner = user(); const data = input({ name: "Samaposha Family", weight: 0.2, measurementUnit: "kg", provenance: { product: { productName: "Samaposha", source: "Gemini Vision AI" }, edits: { productName: "Samaposha Family", weight: "0.2" } } });
  const result = await registerFood(owner, randomUUID(), data); const stored = await Food.findById(result.food._id).lean();
  for (const field of ["name", "brand", "category", "foodType", "barcode", "packageSize", "weight", "measurementUnit", "quantity", "storageLocation", "recognitionSource"]) assert.equal(stored[field], data[field]);
  assert.deepEqual(stored.provenance, data.provenance); assert.equal(stored.manufacturingDate.toISOString().slice(0, 10), data.manufacturingDate);
  const list = await request("/api/foods", owner, undefined, undefined, "GET"); assert.equal(list.data[0].recognitionSource, data.recognitionSource);
});
test("G25 registration requires auth and isolates ownership and inventory updates", async () => {
  assert.equal((await request("/api/foods/register", null, input())).status, 401);
  const owner = user(), outsider = user(); const result = await request("/api/foods/register", owner, input({ userId: outsider }));
  assert.equal(result.data.food.userId, owner);
  assert.equal((await request("/api/foods", outsider, undefined, undefined, "GET")).data.length, 0);
  assert.equal((await request(`/api/foods/${result.data.food._id}`, outsider, { quantity: 8 }, undefined, "PUT")).status, 404);
  const b = await registerFood(outsider, randomUUID(), input());
  await request(`/api/foods/${result.data.food._id}`, owner, { quantity: 1 }, undefined, "PUT");
  assert.equal((await Food.findById(b.food._id)).quantity, 3); assert.notEqual(b.food.catalogueProductId.toString(), result.data.food.catalogueProductId);
});
test("G26 standalone failure after catalogue write recovers with same key", async () => {
  const owner = user(), key = randomUUID(); let fail = true;
  const register = createFoodRegistrationService({ transactions: async () => false, afterCatalogue: async () => { if (fail) throw new Error("Injected database interruption"); } });
  await assert.rejects(register(owner, key, input()), /interruption/); assert.equal(await Food.countDocuments({ userId: owner }), 0);
  fail = false; await register(owner, key, input()); assert.equal(await CatalogueProduct.countDocuments({ ownerId: owner }), 1); assert.equal(await Food.countDocuments({ userId: owner }), 1);
});
test("G26 standalone failure after pantry write stays hidden until retry completes", async () => {
  const owner = user(), key = randomUUID(); let fail = true;
  const register = createFoodRegistrationService({ transactions: async () => false, afterPantry: async () => { if (fail) throw new Error("Interrupted receipt write"); } });
  await assert.rejects(register(owner, key, input()), /Interrupted/);
  assert.equal((await request("/api/foods", owner, undefined, undefined, "GET")).data.length, 0);
  fail = false; await register(owner, key, input()); assert.equal((await request("/api/foods", owner, undefined, undefined, "GET")).data.length, 1);
  assert.equal(await FoodRegistration.countDocuments({ userId: owner }), 1);
});
test("G23 completed receipt never recreates a deleted or consumed batch", async () => {
  const owner = user(), key = randomUUID(); const result = await registerFood(owner, key, input());
  await Food.deleteOne({ _id: result.food._id, userId: owner });
  const replay = await registerFood(owner, key, input()); assert.equal(replay.replayed, true); assert.equal(await Food.countDocuments({ userId: owner }), 0);
});
test("G27/G28/G29 empty optional fields and all supported units persist without inference", async () => {
  const owner = user(); const empty = await registerFood(owner, randomUUID(), input({ brand: "", category: "", packageSize: "1kg", manufacturingDate: null, expiryDate: null }));
  assert.equal(empty.food.weight, null); assert.equal(empty.food.measurementUnit, null);
  for (const unit of ["mg", "g", "kg", "ml", "L", "pieces"]) {
    const result = await registerFood(owner, randomUUID(), input({ weight: 2, measurementUnit: unit }));
    const stored = await Food.findById(result.food._id); assert.equal(stored.weight, 2); assert.equal(stored.measurementUnit, unit);
  }
});
test("G29 API rejects missing and incompatible measurement pairs", async () => {
  const owner = user();
  for (const patch of [{ weight: 2 }, { measurementUnit: "g" }, { weight: 1.5, measurementUnit: "pieces" }, { weight: 1, measurementUnit: "stone" }, { weight: true, measurementUnit: "g" }, { weight: "", measurementUnit: "kg" }]) {
    assert.equal((await request("/api/foods/register", owner, input(patch))).status, 400);
  }
  assert.equal(await Food.countDocuments({ userId: owner }), 0);
});
test("G21/G31 unbarcoded manual products reuse catalogue without fabricated GTIN", async () => {
  const owner = user(); const data = input({ barcode: "", foodType: "unpackaged", name: "Ginger", brand: "", category: "", recognitionSource: "Manual Entry" });
  const a = await registerFood(owner, randomUUID(), data); const b = await registerFood(owner, randomUUID(), data);
  assert.equal(a.food.catalogueProductId.toString(), b.food.catalogueProductId.toString());
  const record = await CatalogueProduct.findById(a.food.catalogueProductId); assert.equal(record.gtin, undefined); assert.equal(record.source, "Manual Entry");
});
for (const action of ["CONSUMED", "WASTED"]) test(`G33/G34 ${action} retains complete snapshot after all food is used`, async () => {
  const owner = user(), key = randomUUID(); const result = await registerFood(owner, key, input({ weight: 200, measurementUnit: "g" }));
  const response = await request(`/api/foods/${result.food._id}/action`, owner, { action, quantity: 3, ...(action === "WASTED" ? { wasteReason: "Spoiled" } : {}) });
  assert.equal(response.status, 200); assert.equal(await Food.countDocuments({ userId: owner }), 0);
  const history = await FoodHistory.findOne({ userId: owner }).lean(); assert.equal(history.quantity, 3); assert.equal(history.action, action);
  assert.equal(history.catalogueProductId.toString(), result.food.catalogueProductId.toString()); assert.equal(history.foodSnapshot.barcode, "4792109000024");
  assert.equal(history.foodSnapshot.weight, 200); assert.equal(history.foodSnapshot.measurementUnit, "g");
  assert.equal((await registerFood(owner, key, input({ weight: 200, measurementUnit: "g" }))).replayed, true);
  assert.equal(await Food.countDocuments({ userId: owner }), 0);
});
