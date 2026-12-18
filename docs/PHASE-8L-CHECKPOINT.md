# Phase 8L checkpoint: mobile and tablet responsiveness

17 December 2026, branch `dev`, based on `272e36e`. Built on the uncommitted Phase 8B to 8K work; **not committed**. Frontend only: no file under `backend/` changed. Everything was tested in an emulated Chromium browser with made-up data, not on physical devices.

## How it was checked

Every page was opened with deliberately long names, brands, storage locations and email addresses, and measured automatically for horizontal overflow, clipped or overlapping text, controls off screen or on top of each other, targets under 24px, tiny charts and content left under the bottom bar.

- Sizes: 320x640, 360x740, 375x667, 390x844, 393x852, 430x932, 480x854, 600x960, 768x1024, 900x1180, 1024x768, 1280x800, 1366x768, 1440x900, 1600x900, 1920x1080, and landscape 640x360, 667x375, 844x390, 932x430, 1024x600, 1180x820.
- First run: 169 of 264 page and size combinations were clean. Final run: 264 of 264. The checker was also tuned along the way (account names that are meant to shorten are ignored, text inside scrolling areas is skipped for the bottom bar, and the text-overlap threshold was raised after a visual check), so the two numbers are not a strict before and after.

## Fixed

- Long account names ran off screen in the header at 900px and wider (the width limit did not apply).
- Dashboard, Pantry and expired-review names, brands and storage places were cut off with "..." or overlapped badges; they now wrap. Chart legend names wrap.
- Dashboard figures were squeezed and cut at 320px; icons now sit above the figures.
- A long dialog title squeezed the close button to 18px wide.
- Phone keyboard: the bottom bar covered focused fields; it now steps aside while typing.
- Landscape phones: the header scrolls away and the bottom bar is compact; the assistant keeps its message box and the Latest button no longer covers New chat.
- Very wide screens: the sign-in panel and card no longer drift to the edges.
- The More menu now includes Profile and settings. A duplicate Use First subtitle in the phone header was removed. Assistant side-panel links are taller.

## Files

`styles/shell.css`, `styles/ui.css`, `pages/Dashboard.css`, `pages/Pantry.css`, `pages/AIChat.css`, `components/charts/charts.css`, `components/layout/` (BottomNav, Sidebar, navConfig).

## Verification (actually executed)

- Page audit: 264 of 264. Dialogs, menus and expanded panels at nine sizes: 124 of 124. Forms with a simulated keyboard: 40 of 40.
- Scanner layout suites: 1521, 29, 36 and 28 checks, all pass. No scanner or camera file changed.
- Page suites: navigation 153, Dashboard 81, Pantry 155, Use First 66, History 76, Analytics 73, assistant 70, sign-in and Profile 139, dialogs 55.
- Playwright Chromium 137 of 137. Frontend unit 338. Build passes. ESLint: the 4 errors from before Phase 8.

## Outstanding

- The real-server browser checks (13, 15, 18, 7, 5 and 16) were rerun on the final code on an isolated database: all pass.
- Not tested: physical phones and tablets, real on-screen keyboards, notched devices, Safari, Firefox.
- Safe areas: the page does not ask to draw under notches (`viewport-fit` is unset), so the browser keeps content inside them; existing inset padding stays in place.
- The assistant shows Markdown tables as plain text if the model writes one (it is told not to unless asked).
