# Phase G QA tracker

Execution: 2026-12-06T11:06:21.932Z. Generated from Playwright JSON, not inferred from implementation.

| Metric | Result |
|---|---:|
| Previously accepted (unchanged) | 24 |
| Newly passed | 47 |
| Failed | 0 |
| Blocked | 0 |
| Not run | 0 |
| Remaining | 0 |
| Total | 71 |
| Completion | 100.0% |

The 24 accepted checks are carried forward from the user's baseline, including G3.2, G3.3 and G5.3. Their original individual tracker was not present in this checkout; no statuses for the other accepted IDs have been invented or reopened.

PASS here means an automated workflow assertion passed with synthetic camera input and mocked external APIs. It does not certify physical barcode decoding or live Gemini accuracy. G5.4 source preservation also has a direct state regression; G12/G14 have isolated MongoDB integration coverage. See [the report](QA-G1-G17-REPORT.md) for execution details and limits.

| ID | Executed check | Status | Evidence |
|---|---|---|---|
| G5.4 | package size and recognition source survive switching | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L99) |
| G5.5 | Start New Food clears barcode information | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L106) |
| G6.2 | packaged Gemini result recommends expiry | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L107) |
| G6.4 | product then expiry then barcode preserves all information | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L108) |
| G7.1 | start new food with expiry first | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L113) |
| G7.2 | confirm both recognized dates | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L114) |
| G7.3 | expiry first recommends food identification | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L115) |
| G7.4 | product confirmation retains earlier dates | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L116) |
| G8.1 | start new food with barcode first | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L117) |
| G8.2 | known barcode details are confirmed with leading zeros | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L118) |
| G8.4 | expiry confirmation retains barcode details | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L119) |
| G9.1 | expiry-only draft detects missing food name | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L120) |
| G9.2 | packaged food without dates recommends expiry | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L121) |
| G9.4 | ginger does not require barcode | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L122) |
| G9.5 | missing brand and category displayed as optional | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L123) |
| G10.3 | warning before switching unconfirmed scan | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L128) |
| G10.4 | cancelling switch retains unconfirmed scan | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L133) |
| G10.5 | accepting switch discards only unconfirmed preview | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L137) |
| G10.6 | switching blocked during Gemini and catalogue requests | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L143) |
| G10.7 | reset clears scans manual edits storage and dates | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L156) |
| G11.1 | register entirely manually | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L160) |
| G11.3 | saved name brand category update summary | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L166) |
| G11.4 | cancel discards unsaved editor changes | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L167) |
| G12.1 | manually save manufacturing date | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L171) |
| G12.2 | manually save expiry date | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L172) |
| G12.3 | correct scanned expiry in shared editor | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L173) |
| G12.4 | reject manufacturing later than expiry | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L174) |
| G13.1 | valid unregistered barcode displays Unknown Product | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L178) |
| G13.2 | Scan Product with Gemini switches to product scanner | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L179) |
| G13.3 | linking barcode requires confirmation and supports cancellation | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L180) |
| G13.4 | linked barcode and quantity survive switch | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L185) |
| G13.5 | Gemini confirmation retains linked barcode | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L186) |
| G14.1 | manufacturing-only confirmation | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L187) |
| G14.2 | expiry-only confirmation | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L188) |
| G14.3 | blank dates accepted as reviewed | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L189) |
| G14.4 | No Dates Available clears both previous dates | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L190) |
| G15.3 | zero and letters block quantity saving | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L191) |
| G15.4 | quantity three survives all scanner switches | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L195) |
| G15.5 | reset restores quantity one | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L199) |
| G16.2 | storage selection persists through switching | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L201) |
| G16.3 | storage selection persists through switching | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L201) |
| G17.1 | matching Gemini catalogue fields merge without conflict | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L206) |
| G17.2 | differing names show conflict warning | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L210) |
| G17.3 | choose scanner value to resolve conflict | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L211) |
| G17.4 | custom corrected name updates merged summary | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L212) |
| G17.5 | restore returns original scanner conflicts | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L213) |
| G17.6 | original scan values survive manual corrections | PASS | [Browser assertion](../frontend/tests/e2e/phaseG.spec.js#L214) |
