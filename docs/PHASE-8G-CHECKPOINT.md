# Phase 8G checkpoint: immersive scanner UI

16 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B to 8F work. Implemented and tested locally; **not committed**. Awaiting owner review at `http://localhost:5173/scan`.

## Scope

Presentation only. No file under `backend/` changed. No change to `frontend/src/hooks/`, `utils/camera/`, `services/` or `LiveBarcodeOverlay.jsx` (empty `git diff`). In `ScanFood.jsx` no state, effect, handler or request code changed: the only changes above `return` are two imports for UI pieces, the stylesheet import and constants holding the existing control elements (same conditions and handlers) so the camera layout and the diagnostic layout can place them differently. The diagnostic and manual-test modes keep their old look.

## Camera geometry

- What is analysed (unchanged): photo and barcode capture use the whole native camera frame; text reading and automatic-capture quality checks use its central 80%. No mode has a smaller region.
- The preview now uses `object-fit: contain`, so the whole frame is always visible and nothing that is captured is cropped off screen. The old preview used `cover`; on a 1440x900 screen it showed less than half of a 16:9 frame.
- `components/scanner/ScanGuides.jsx` places the guides on the real shown frame: green corners mark the central 80%; Barcode and Expiry add an inner aiming shape, which is an alignment aid and not a scanning limit.
- The live barcode outline reads the computed `object-fit`, so it still lines up (checked with a full-frame box).

## What changed visually

- Full-height camera stage with floating close button, "Scan Food" title, Auto Scan pill (ON, OFF, PAUSED) and camera switch.
- Compact Product / Expiry / Barcode selector, large white shutter, gallery icon button (the same file input, visually hidden), compact manual-entry chips.
- Phone portrait: preview above a compact control area. Laptop and desktop: full-width preview above a one-line control bar. Phone landscape: controls on a right-hand rail.
- Guidance in a floating pill with a green, amber or red dot taken from the scanner's existing state.
- Results, confirmation, draft, edit dialog and manual barcode entry in ShelfLife green glass: a side panel on desktop, a sheet under the camera on phones.
- SVG icons replace the emojis and text glyphs on the controls and mode buttons.

## Kept as before

Register Manually (opens the product form), Enter Food Details Manually (opens the full food editor), Enter Date Manually, Enter Barcode Manually and Scan with AI are separate workflows and all remain. No torch control (not supported). No swipe gesture was added.

## Files

Created: `components/scanner/ScanGuides.jsx`, `components/scanner/containedRect.js`, `pages/ScannerResults.css`.
Modified: `pages/ScanFood.jsx` (markup), `pages/ScannerExperience.css` (rewritten), `components/AutomaticScanner.jsx` (colour cue attribute), `components/AddFoodScanner.jsx` (icons, `aria-pressed`), `components/FoodDraftSummary.jsx` (icons), `docs/PROJECT-STATUS.md`.

## Verification (actually executed)

- Frontend unit tests 311 pass. Playwright Chromium suite 137 of 137, no spec or assertion changed. Production build passes. ESLint: only the 6 errors that existed before Phase 8, including the undefined `extractBarcodeDigitRegion` in `barcodeService.js`, which stays for a separately approved fix.
- Geometry and responsive script (mocked API, synthetic camera): 695 of 695 at 320 to 1920px wide, portrait and landscape, with 16:9, 9:16 and 4:3 streams: whole frame shown, guide equals the central 80% within 1.5px, controls do not overlap or leave the screen, at least 40px, no scrolling while framing, control area does not cover the guide area, barcode outline lines up.
- State script: 36 of 36 (processing, results, editing, confirmation, manual date and barcode, edit dialog, camera denied, keyboard order and focus outlines, gallery opens the file picker, mode switching keeps the same stream, reduced motion, no food write before final confirmation).
- Real laptop webcam (numbers only, no image saved or sent, Auto Scan off, AI and lookup requests blocked): 1920x1080 stream; shown 1440x810 at 1440x900 and 1205x678 at 1366x768 with identical aspect ratio; controls below the guide area.
- Result-type script: 28 of 28 on desktop and mobile (no food detected, recognition failure with provider text hidden, uncertain product with suggestions, barcode found, unknown and correct-details editor, AI-read expiry with details, edit dialog, registration success and error): no pale text on the light cards, nothing off screen. It found and led to fixing a white-on-light selected suggestion chip and two faint notes.
- Earlier suites still pass: Use First 66, Pantry 155, Dashboard 81, shell 152.

## Visible additions

The Auto Scan pill reads PAUSED while the scanner is paused. The guidance dot colour follows the existing scanner state.

## Local servers

Both dev servers were found stopped at the start of this phase and were restarted (frontend `npm run dev` with `NODE_ENV=development`, backend `npm start`).

## Needs manual testing by the owner

Look of the real webcam preview; real recognition of a physical product, barcode and printed date; phone camera (orientation, front and back switching, address bar behaviour); iOS Safari; screen readers. None of these were tested.

## Notes

- The laptop preview is not mirrored because the app asks for the rear camera and mirrors only when the user switches to the front one. Changing that would change behaviour.
- The camera switch button shows even with a single webcam (existing behaviour).
- On phones the preview has black margins when the camera's shape differs from the screen; filling them would crop the captured frame.
- The result card's check mark is still a text glyph inside the recognition component.

## 8G.1: full-screen camera correction

16 December 2026, after owner review on the real laptop webcam: the preview was shown whole, which left large black areas. Frontend presentation only.

- The camera is now the background of the whole scanner and fills the screen (`object-fit: cover`) in every viewport. Controls float over it with top and bottom gradients; there are no separate header or dock panels.
- "Full frame" is an optional button, shown only when edges are cropped. It shows the whole camera frame. Capture and recognition are identical either way: they read the whole native frame. On a portrait viewport with a landscape webcam the fill view hides about three quarters of the width on screen.
- The faint outline is the real central 80% region and can run off screen; the bright corners are an aiming aid placed inside it, clear of the controls.
- Manual entry is one button that opens the existing actions (Register Manually, Enter Food Details Manually, Enter Date Manually, Enter Barcode Manually). Scan with AI sits where the gallery button is in Barcode mode.
- While a food draft is waiting, the camera still fills the screen; the draft follows below ("View food draft") on phones and sits in a side panel on desktop.
- The camera switch is at the top right, following the written request over the attached mockup (which shows it beside the shutter).
- Files: `components/scanner/ScanGuides.jsx`, `previewGeometry.js` (replaces `containedRect.js`), `ManualMenu.jsx`, `pages/ScanFood.jsx` (markup), `pages/ScannerExperience.css`, `pages/ScannerResults.css`.
- Spec edits: `phaseG`, `registration`, `scannerExperience` and `finalIntegration` specs gained an `openManual(page)` step before manual-button clicks (16 in all). No assertion was removed or weakened.
- Verification: Chromium 137/137, unit 311, build passes, ESLint only the 6 older errors, geometry and responsive script 1107/1107 plus 7/7 draft layouts, scanner states 36/36, result types 28/28.
- Real webcam (opened headlessly, 1920x1080, nothing saved or viewed, API blocked): picture covers 100% of the screen at 1366x768, 1920x960, 1440x900, 844x390, 390x844 and 768x1024. Visual check of the real preview is still the owner's.

## 8G.2: mobile immersive camera

16 December 2026. Frontend presentation only.

- Cause of the letterboxed phone view: an unfinished 8G.1 build switched to Full frame automatically when the screen was narrow and the webcam landscape. The dev server reloads live, so it was visible during review. The automatic switch was removed; no CSS override, stored preference or resize rule was involved in the final code.
- Full frame is chosen only by the visitor, through a labelled Immersive / Full frame switch under the title (at the left side on a phone in landscape). It is shown only when filling the screen crops the picture. The choice is not stored; a reload starts in Immersive.
- The paused and resume feedback is one compact row. Pause and resume behaviour is unchanged.
- Verification: phone sizes 320x568, 360x800, 375x812, 390x844, 393x852 and 430x932 with 1920x1080 and 1080x1920 streams, resizing without reload (same camera stream), emulated iPhone 13, iPhone SE and Pixel 7, and the paused message: 29/29. Geometry and responsive script 1521/1521 plus 7/7. Chromium 137/137, unit 311, scanner states 36/36, result types 28/28, build passes, ESLint only the 6 older errors.
- Phone testing was browser emulation only. A physical phone needs HTTPS for camera access, so the local http address will not work from a phone.

## Recommended next step: Phase 8H (consumption, waste and history).
