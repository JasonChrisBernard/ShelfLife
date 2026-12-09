# H21–H26 QA tracker

9 December 2026. Final automated result: 507 passed, 0 failed, 0 blocked, 0 pending. Includes 498 existing and 9 new cases. No skipped tests. Counts and raw result hashes are in [execution evidence](QA-H21-H26-EVIDENCE.json).

| ID | Expected behavior | Actual automated observation | Status |
|---|---|---|---|
| H21 | One frontend vision request per attempt, optional explicit retry, bounded deadline | Product/expiry, manual race, Strict Mode and retry tests passed. Product capture sent one request. Double-clicked retry produced one additional request for the same image. | PASS |
| H22 | Fresh consensus, preserved GTIN, one lookup per attempt | Both optical barcode fixtures reached lookup. Injected Samaposha and Bristol each triggered one lookup. Replayed older frames could not replace a newer code. | PASS |
| H23 | Avoid repeated canvas resets, preserve image settings | Equal barcode bytes, 90 to 2 dimension writes; quality benchmark and integration suites passed. See report for timing spread. | PASS |
| H24 | Obsolete work cannot update a different attempt or draft | Background/close, rapid mode changes, camera switching, toggles, new-food and late-result tests passed. Disconnected camera allowed a new manual lookup. | PASS |
| H25 | Poor images offer a manual recovery path | Dark expiry test had zero automatic requests before the hint, one after shutter. Existing motion/glare/detail/stability tests passed. | PASS |
| H26 | Actionable camera failures, no repeated permission prompt, manual alternatives | Five message/capability unit cases passed. Browser observed one initial permission request and one explicit retry. Track termination and camera-denied manual workflows passed. | PASS |

## New individual assertions

- PASS — H26 recovery for NotAllowedError
- PASS — H26 recovery for NotFoundError
- PASS — H26 recovery for NotReadableError
- PASS — H26 recovery for AbortError
- PASS — H26 insecure contexts and missing APIs have distinct recovery paths
- PASS — H22 delayed older frames cannot rewind a newer barcode observation
- PASS — H26 permission denial prompts once and retries only on request
- PASS — H24 H26 disconnected camera permits manual barcode lookup
- PASS — H25 prolonged dark expiry frame offers shutter without an automatic request

Physical cameras, real packaging, live providers and mobile performance remain unverified and are excluded from automated totals.
