# H27–H32 acceptance tracker

The evidence JSON lists individual assertions by test title and suite. Provider responses are deterministic. The registration flow uses the application API and an isolated MongoDB instance.

| ID | Expected behavior | Execution evidence and observed result | Status |
|---|---|---|---|
| H27 | One stable product capture advances to editable review. Manual capture, upload and intentional retries remain available. | Automatic scanner tests cover packaged recognition, progress, retries and duplicate attempts. The upload test edits unpackaged garlic, sets quantity to 3, checks heading focus and confirms into the draft with zero registration writes. | PASS |
| H28 | Stable expiry capture advances to review. Uncertain, missing and invalid dates remain editable. Existing product data survives. | Date parser, confirmation and automatic scanner regressions exercise supported and ambiguous formats. The faded fixture received unreadable provider evidence and both fields stayed blank. The three-scanner flow retained product, quantity and barcode. | PASS |
| H29 | Fresh matching decodes trigger one validated lookup. Preserve leading zeros, catalogue priority, private records and intentional retry. | Barcode consensus, normalization, optical fixture and catalogue tests cover known Sri Lankan and international codes, unknown codes, provider errors, manual registration and owner isolation. The tablet test recovered from 429 on explicit retry. | PASS |
| H30 | Scanner changes, navigation, retry and registration preserve the correct draft and inventory. | Delayed upload navigation discarded the previous result and allowed a new food. The automatic product → barcode → expiry flow counted each request and verified the saved batch. Registration regressions cover reload recovery, independent batches, pantry refresh and consumed/wasted history. | PASS |
| H31 | Usable controls and recovery paths across tested layouts and browsers. | Chromium layout, keyboard, labels, reduced motion, camera error, background, timeout and provider failure tests. Targeted WebKit tablet run checked unsupported camera, file fallback, keyboard focus, navigation and retry. | PASS for executed coverage |
| H32 | Existing guarantees survive complete integration. | Complete suites, build, scoped lint and whitespace checks. Registration tests exercise user scoping, validation, idempotency, retry and transaction rollback. | PASS for automated acceptance |
| H31-FX | Run compatibility checks in Firefox where installed. | Playwright Firefox executable unavailable on this host. | BLOCKED |

Physical cameras, native assistive technology and live providers require separate validation. Browser navigation coverage uses the application's pantry/scan routes. Full-document back/forward cache behavior remains unverified.
