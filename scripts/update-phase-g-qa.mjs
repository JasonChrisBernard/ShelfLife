import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

// This updates only the 47 pending IDs supplied for this run. Accepted history is retained.
const groups = {
  5: [4, 5], 6: [2, 4], 7: [1, 2, 3, 4], 8: [1, 2, 4], 9: [1, 2, 4, 5],
  10: [3, 4, 5, 6, 7], 11: [1, 3, 4], 12: [1, 2, 3, 4], 13: [1, 2, 3, 4, 5],
  14: [1, 2, 3, 4], 15: [3, 4, 5], 16: [2, 3], 17: [1, 2, 3, 4, 5, 6],
};
const expectedIds = Object.entries(groups).flatMap(([group, numbers]) => numbers.map(number => `G${group}.${number}`));
const report = JSON.parse(readFileSync(new URL("../frontend/test-results/phase-g.json", import.meta.url), "utf8"));
function specs(suites) { return suites.flatMap(suite => [...suite.specs, ...specs(suite.suites || [])]); }
const cases = specs(report.suites);
const rows = expectedIds.map(id => {
  const spec = cases.find(item => item.title.startsWith(id + " "));
  const executions = spec?.tests.flatMap(item => item.results) || [];
  const status = !executions.length || executions.every(item => item.status === "skipped") ? "NOT RUN"
    : executions.some(item => item.status === "interrupted") ? "BLOCKED"
    : executions.every(item => item.status === "passed") ? "PASS" : "FAIL";
  return { id, status, title: spec?.title.slice(id.length + 1) || "No result in this run", line: spec?.line };
});
const count = status => rows.filter(row => row.status === status).length;
const passed = count("PASS");
const output = `# Phase G QA tracker\n\n` +
  `Execution: ${report.stats.startTime}. Generated from Playwright JSON, not inferred from implementation.\n\n` +
  `| Metric | Result |\n|---|---:|\n| Previously accepted (unchanged) | 24 |\n| Newly passed | ${passed} |\n| Failed | ${count("FAIL")} |\n| Blocked | ${count("BLOCKED")} |\n| Not run | ${count("NOT RUN")} |\n| Remaining | ${47 - passed} |\n| Total | 71 |\n| Completion | ${((24 + passed) / 71 * 100).toFixed(1)}% |\n\n` +
  `The 24 accepted checks are carried forward from the user's baseline, including G3.2, G3.3 and G5.3. Their original individual tracker was not present in this checkout; no statuses for the other accepted IDs have been invented or reopened.\n\n` +
  `PASS here means an automated workflow assertion passed with synthetic camera input and mocked external APIs. It does not certify physical barcode decoding or live Gemini accuracy. G5.4 source preservation also has a direct state regression; G12/G14 have isolated MongoDB integration coverage. See [the report](QA-G1-G17-REPORT.md) for execution details and limits.\n\n` +
  `| ID | Executed check | Status | Evidence |\n|---|---|---|---|\n` +
  rows.map(row => `| ${row.id} | ${row.title} | ${row.status} | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L${row.line || 1}) |`).join("\n") + "\n";
mkdirSync(new URL("../docs/", import.meta.url), { recursive: true });
writeFileSync(new URL("../docs/QA-G1-G17-TRACKER.md", import.meta.url), output);
console.log(`Updated 47 pending checks: ${passed} PASS, ${count("FAIL")} FAIL, ${count("BLOCKED")} BLOCKED, ${count("NOT RUN")} NOT RUN.`);
