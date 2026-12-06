import express from "express";
import CatalogueProduct from "../models/CatalogueProduct.js";
import OpenFoodFactsCache from "../models/OpenFoodFactsCache.js";
import { createCatalogueService } from "../services/catalogueCore.js";
import { createCatalogueProviders } from "../services/catalogueProviders.js";

export async function ensureCatalogueIndexes() {
  // Install the replacement before removing the old null-restricting unique index.
  // Existing owner+GTIN uniqueness and all catalogue documents remain intact.
  await Promise.all([CatalogueProduct.createIndexes(), OpenFoodFactsCache.createIndexes()]);
  const indexes = await CatalogueProduct.collection.indexes();
  const legacy = indexes.find(index => index.name === "ownerId_1_gtin_1" && index.unique && !index.partialFilterExpression &&
    index.key.ownerId === 1 && index.key.gtin === 1 && Object.keys(index.key).length === 2);
  if (legacy) await CatalogueProduct.collection.dropIndex(legacy.name);
}

export const catalogueRepository = {
  findPersonal: (ownerId, gtin) => CatalogueProduct.findOne({ ownerId, gtin }).maxTimeMS(450).lean().exec(),
  findOff: (gtin, environment) => OpenFoodFactsCache.findOne({ gtin, environment }).maxTimeMS(450).lean().exec(),
  saveOff: (gtin, environment, fields) => OpenFoodFactsCache.findOneAndUpdate({ gtin, environment }, { $set: fields },
    { upsert: true, new: true, runValidators: true, maxTimeMS: 450 }).lean().exec(),
  async savePersonal(ownerId, gtin, fields) {
    const filter = { ownerId, gtin };
    const update = { $set: fields };
    const options = { upsert: true, new: true, runValidators: true, maxTimeMS: 2000 };
    try { return await CatalogueProduct.findOneAndUpdate(filter, update, options).lean().exec(); }
    catch (error) {
      // A simultaneous first registration can lose the insert race. Update that same owner's row.
      if (error.code !== 11000) throw error;
      return CatalogueProduct.findOneAndUpdate(filter, update, { ...options, upsert: false }).lean().exec();
    }
  },
};

export function createProductCatalogueRouter({ requireAuth, getUserId = req => req.session?.userId,
  service = createCatalogueService({ repository: catalogueRepository, providers: createCatalogueProviders() }),
}) {
  const router = express.Router();
  router.use(requireAuth);
  router.use((req, res, next) => {
    // Account-specific lookups must never enter a browser or shared proxy cache.
    res.set("Cache-Control", "no-store");
    next();
  });
  const handle = action => async (req, res) => {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    res.once("close", cancel);
    try {
      const result = await action(getUserId(req), req, controller.signal);
      if (!res.destroyed && !res.writableEnded) res.json({ success: true, ...result });
    } catch (error) {
      if (!controller.signal.aborted && !res.destroyed && !res.writableEnded) {
        const status = [400, 401, 404, 409, 429, 504].includes(error.status) ? error.status : 503;
        res.status(status).json({ success: false, message: req.method === "PUT" && [503, 504].includes(status)
          ? "Saving could not be verified. Look up the barcode before retrying; your details may have been saved."
          : status === 503 ? "The product catalogue is unavailable. Please try again." : error.message });
      }
    } finally { res.off("close", cancel); }
  };
  router.get("/:barcode", handle((owner, req, signal) => service.lookup(owner, req.params.barcode, { signal })));
  router.put("/:barcode", handle((owner, req, signal) => service.register(owner, req.params.barcode, req.body, { signal })));
  return router;
}
