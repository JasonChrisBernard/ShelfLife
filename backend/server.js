import app from "./src/app.js";
import connectDB from "./src/config/db.js";
import { ensureCatalogueIndexes } from "./src/routes/productCatalogueRoutes.js";
import { ensureRegistrationIndexes } from "./src/services/foodRegistrationService.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  await ensureCatalogueIndexes();
  await ensureRegistrationIndexes();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 ShelfLife server running on port ${PORT}`);
  });
};

startServer().catch(error => {
  console.error("Server startup failed:", error.message);
  process.exitCode = 1;
  process.exit(1);
});
