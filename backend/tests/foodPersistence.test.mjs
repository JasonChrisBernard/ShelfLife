import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import Food from "../src/models/Food.js";
import foodRoutes from "../src/routes/foodRoutes.js";
import CatalogueProduct from "../src/models/CatalogueProduct.js";
import { catalogueRepository, createProductCatalogueRouter, ensureCatalogueIndexes } from "../src/routes/productCatalogueRoutes.js";
import { createCatalogueService } from "../src/services/catalogueCore.js";
import { requireAuth } from "../src/middleware/authMiddleware.js";
import { getExpiryInfo } from "../src/utils/expiryUtils.js";

// Never load .env or accept a remote URI. Every record belongs to this disposable process.
let mongo, server, url;
const owner = new mongoose.Types.ObjectId().toString();
const other = new mongoose.Types.ObjectId().toString();
let offCalls = 0, upcCalls = 0;
before(async () => {
  mongo = await MongoMemoryServer.create({ instance: { dbName: "shelflife_phase_g_qa", ip: "127.0.0.1" } });
  const uri = mongo.getUri();
  assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:/);
  await mongoose.connect(uri, { dbName: "shelflife_phase_g_qa" });
  await ensureCatalogueIndexes();
  const app = express();
  app.use(express.json());
  // Inject isolated authenticated identities; production auth middleware still runs.
  app.use((req, res, next) => { req.session = { userId: req.headers["x-test-user"] }; next(); });
  app.use("/api/foods", foodRoutes);
  const service = createCatalogueService({ repository: catalogueRepository, providers: {
    openFoodFacts: async () => { offCalls++; return null; },
    upcitemdb: async () => { upcCalls++; return null; },
  } });
  app.use("/api/product-catalogue", createProductCatalogueRouter({ requireAuth, service }));
  server = app.listen(0, "127.0.0.1"); await once(server, "listening");
  url = `http://127.0.0.1:${server.address().port}`;
}, { timeout: 180000 });
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await mongo?.stop(); // Removes only this temporary server's own files.
});
async function request(path, { method = "GET", body, user = owner } = {}) {
  const response = await fetch(url + path, { method, headers: { "Content-Type": "application/json", ...(user ? { "x-test-user": user } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, data: await response.json() };
}
const base = () => ({ name: "QA food", quantity: 3, category: "Other", storageLocation: "Refrigerator", purchaseDate: "2026-11-01" });
const create = body => request("/api/foods", { method: "POST", body: { ...base(), ...body } });

for (const [id, dates] of [
  ["G14.1", { manufacturingDate: "2026-11-11" }],
  ["G14.2", { expiryDate: "2099-07-11" }],
  ["G14.3", { manufacturingDate: null, expiryDate: null }],
]) {
  test(`${id} real MongoDB persists and retrieves optional dates through Express`, async () => {
    const result = await create(dates); assert.equal(result.status, 201, JSON.stringify(result.data));
    const stored = await Food.findById(result.data._id).lean();
    assert.equal(stored.manufacturingDate?.toISOString().slice(0, 10) ?? null, dates.manufacturingDate ?? null);
    assert.equal(stored.expiryDate?.toISOString().slice(0, 10) ?? null, dates.expiryDate ?? null);
    const list = await request("/api/foods"); assert.equal(list.status, 200);
    const retrieved = list.data.find(food => food._id === result.data._id); assert.ok(retrieved);
    if (!dates.expiryDate) { assert.equal(retrieved.daysRemaining, null); assert.equal(retrieved.expiryStatus, "Not specified"); }
  });
}
test("G14.4 API clearing uses null and updates the same record", async () => {
  const { data } = await create({ manufacturingDate: "2026-11-11", expiryDate: "2099-07-11" });
  const count = await Food.countDocuments();
  const result = await request(`/api/foods/${data._id}`, { method: "PUT", body: { manufacturingDate: "", expiryDate: null } });
  assert.equal(result.status, 200); assert.equal(result.data.manufacturingDate, null); assert.equal(result.data.expiryDate, null);
  assert.equal(await Food.countDocuments(), count);
  assert.equal((await Food.findById(data._id)).expiryDate, null);
});
test("G12.4 rejects chronology in create and partial update without altering stored dates", async () => {
  assert.equal((await create({ manufacturingDate: "2028-01-01", expiryDate: "2027-01-01" })).status, 400);
  const { data } = await create({ manufacturingDate: "2026-11-11", expiryDate: "2027-07-11" });
  const result = await request(`/api/foods/${data._id}`, { method: "PUT", body: { manufacturingDate: "2028-01-01" } });
  assert.equal(result.status, 400); assert.equal((await Food.findById(data._id)).manufacturingDate.toISOString().slice(0, 10), "2026-11-11");
});
test("API rejects invalid dates and quantities without inserting records", async () => {
  const count = await Food.countDocuments();
  for (const expiryDate of ["2027-02-30", "garbage", 0, {}, "2027-13-01"]) assert.equal((await create({ expiryDate })).status, 400);
  for (const quantity of [0, "letters", "", -1, 1.5]) assert.equal((await create({ quantity })).status, 400);
  assert.equal(await Food.countDocuments(), count);
});
test("optional dates preserve authentication and owner isolation", async () => {
  assert.equal((await request("/api/foods", { user: null })).status, 401);
  const { data } = await create({ userId: other }); assert.equal(data.userId, owner);
  assert.equal((await request(`/api/foods/${data._id}`, { method: "PUT", body: { expiryDate: null }, user: other })).status, 404);
  const changed = await request(`/api/foods/${data._id}`, { method: "PUT", body: { userId: other, name: "Still mine" } });
  assert.equal(changed.data.userId, owner);
});
test("legacy records without optional fields remain visible and editable", async () => {
  const inserted = await Food.collection.insertOne({ ...base(), purchaseDate: new Date("2026-11-01"), userId: new mongoose.Types.ObjectId(owner) });
  assert.ok((await request("/api/foods")).data.some(food => food._id === inserted.insertedId.toString()));
  const result = await request(`/api/foods/${inserted.insertedId}`, { method: "PUT", body: { expiryDate: "2099-01-01" } });
  assert.equal(result.status, 200);
});
test("undated food is never classified expired or assigned a fake date", async () => {
  assert.deepEqual(getExpiryInfo(null), { daysRemaining: null, expiryStatus: "Not specified" });
  const { data } = await create({});
  for (const path of ["/api/foods/expired", "/api/foods/use-first"]) {
    const result = await request(path); assert.equal(result.status, 200);
    assert.ok(!result.data.some(food => food._id === data._id));
  }
});
test("G13.1 real catalogue fallback returns unknown using mocked external providers", async () => {
  const payload = "991234567890";
  const sum = [...payload].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0);
  const barcode = payload + ((10 - sum % 10) % 10);
  const result = await request(`/api/product-catalogue/${barcode}`);
  assert.equal(result.status, 200, JSON.stringify(result.data)); assert.equal(result.data.status, "unknown");
  assert.ok(offCalls > 0); assert.ok(upcCalls > 0);
});
test("catalogue updates normalized barcode without duplicates or pantry fields", async () => {
  const path = "/api/product-catalogue/0075069002005";
  const registration = { productName: "QA Bristol", brand: "Bristol", packageSize: "454g", independentEntry: true, quantity: 9, expiryDate: "2099-01-01" };
  const first = await request(path, { method: "PUT", body: registration }); assert.equal(first.status, 200);
  const second = await request("/api/product-catalogue/00075069002005", { method: "PUT", body: { ...registration, productName: "Corrected Bristol" } }); assert.equal(second.status, 200);
  const records = await CatalogueProduct.find({ ownerId: owner }).lean(); assert.equal(records.length, 1);
  assert.equal(records[0].productName, "Corrected Bristol"); assert.equal(records[0].quantity, undefined); assert.equal(records[0].expiryDate, undefined);
  const calls = offCalls + upcCalls;
  assert.equal((await request(path)).data.product.source, "MongoDB catalogue"); assert.equal(offCalls + upcCalls, calls);
  assert.equal((await request(path, { user: other })).data.status, "unknown");
});
