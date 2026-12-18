// Test-only application host. Never imports app.js/config/db.js or loads .env.
import express from "express";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import foodRoutes from "../../src/routes/foodRoutes.js";
import historyRoutes from "../../src/routes/historyRoutes.js";
import Food from "../../src/models/Food.js";
import FoodHistory from "../../src/models/FoodHistory.js";
import CatalogueProduct from "../../src/models/CatalogueProduct.js";
import FoodRegistration from "../../src/models/FoodRegistration.js";
import { createCatalogueService } from "../../src/services/catalogueCore.js";
import { catalogueRepository, createProductCatalogueRouter, ensureCatalogueIndexes } from "../../src/routes/productCatalogueRoutes.js";
import { createFoodRegistrationService, ensureRegistrationIndexes } from "../../src/services/foodRegistrationService.js";
import { createFoodRegistrationController } from "../../src/controllers/foodRegistrationController.js";
import { requireAuth } from "../../src/middleware/authMiddleware.js";
import { createChatHandler } from "../../src/controllers/aiController.js";
import { catalogue, barcodes } from "../../../frontend/tests/fixtures/phaseG.js";

const mongo = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1", dbName: "shelflife_browser_qa", launchTimeout: 60000 } });
if (!mongo.getUri().startsWith("mongodb://127.0.0.1:")) throw new Error("Nonlocal QA database refused.");
await mongoose.connect(mongo.getUri());
await ensureCatalogueIndexes(); await ensureRegistrationIndexes();
const app = express(); app.use(express.json({ limit: "100kb" }));
const faults = new Map();
app.get("/__qa/health", (req, res) => res.json({ isolated: true }));
app.use((req, res, next) => { const owner = req.get("x-test-user"); req.session = { userId: /^[a-f0-9]{24}$/.test(owner || "") ? owner : undefined }; next(); });
app.get("/__qa/records", requireAuth, async (req, res) => {
  const userId = req.session.userId;
  res.json({ foods: await Food.find({ userId }).lean(), catalogue: await CatalogueProduct.find({ ownerId: userId }).lean(),
    history: await FoodHistory.find({ userId }).lean(), receipts: await FoodRegistration.find({ userId }).lean() });
});
app.post("/__qa/fail-once", requireAuth, (req, res) => { faults.set(req.session.userId, true); res.json({ ok: true }); });
const register = createFoodRegistrationService({ afterCatalogue: async ({ userId }) => {
  if (faults.delete(userId)) throw new Error("Injected catalogue-to-pantry interruption");
} });
app.post("/api/foods/register", requireAuth, createFoodRegistrationController(register));
app.use("/api/foods", foodRoutes); app.use("/api/history", historyRoutes);
// The real chat handler with a stand-in for the model: the reply reports which facts it was given.
app.post("/api/ai/chat", requireAuth, createChatHandler({ ask: async messages => {
  const facts = JSON.parse(messages[0].content.split("<shelflife_data>\n")[1].split("\n</shelflife_data>")[0]);
  return `Use first: ${facts.pantry.useFirst.items.map(item => item.name).join(", ")}. Expired: ${facts.pantry.expired.items.map(item => item.name).join(", ")}. Wasted units: ${facts.history.allTime.wastedUnits}. Earlier turns: ${messages.length - 2}.`;
} }));
const service = createCatalogueService({ repository: catalogueRepository, providers: {
  openFoodFacts: async gtin => {
    const key = Object.keys(barcodes).find(key => barcodes[key].padStart(14, "0") === gtin);
    return key ? catalogue[key] : null;
  }, upcitemdb: async () => null,
} });
app.use("/api/product-catalogue", createProductCatalogueRouter({ requireAuth, service }));
const server = app.listen(5180, "127.0.0.1", () => console.log("Isolated QA API ready"));
let stopping = false;
const stop = async () => { if (stopping) return; stopping = true; await new Promise(resolve => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); };
app.post("/__qa/shutdown", (req, res) => { res.json({ ok: true }); setImmediate(() => stop().then(() => process.exit(0))); });
process.on("SIGTERM", () => stop().then(() => process.exit(0)));
process.on("SIGINT", () => stop().then(() => process.exit(0)));
