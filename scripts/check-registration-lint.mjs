import { createRequire } from "node:module";
const require = createRequire(new URL("../frontend/package.json", import.meta.url));
const { ESLint } = require("eslint");
const globals = require("globals");
const js = require("@eslint/js");
const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [{
  files: ["**/*.{js,mjs}"], languageOptions: { globals: globals.node, sourceType: "module" }, rules: js.configs.recommended.rules,
}] });
const files = ["backend/server.js", "backend/src/controllers/foodRegistrationController.js", "backend/src/controllers/foodController.js",
  "backend/src/controllers/foodActionController.js", "backend/src/models/Food.js", "backend/src/models/FoodHistory.js", "backend/src/models/FoodRegistration.js",
  "backend/src/models/CatalogueProduct.js", "backend/src/services/foodRegistrationService.js", "backend/src/services/catalogueCore.js",
  "backend/src/routes/foodRoutes.js", "backend/src/routes/productCatalogueRoutes.js", "backend/src/utils/registrationInput.js",
  "backend/tests/foodRegistration.test.mjs", "backend/tests/registrationTransactions.test.mjs", "backend/tests/support/browserServer.mjs"];
const results = await eslint.lintFiles(files);
const errors = results.reduce((count, result) => count + result.errorCount, 0);
const warnings = results.reduce((count, result) => count + result.warningCount, 0);
console.log((await eslint.loadFormatter("stylish")).format(results));
console.log(`Backend registration lint: ${files.length} files, ${errors} errors, ${warnings} warnings.`);
process.exitCode = errors ? 1 : 0;
