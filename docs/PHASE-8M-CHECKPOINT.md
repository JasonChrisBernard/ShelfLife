# Phase 8M checkpoint: motion and accessibility

17 December 2026, branch `dev`, based on `272e36e`. Built on the uncommitted Phase 8B to 8L work; **not committed**. Frontend only: no file under `backend/` changed. Tested in Chromium with made-up data.

The aim was WCAG 2.2 AA. The checks below are automated or scripted and cover part of it. **This is not a claim of conformance**: no screen reader, no axe or similar tool (none is installed and nothing was downloaded), no user testing.

## Motion

CSS only, no animation library. Already in place and measured: page transitions, sidebar, navigation, menus, dialogs, bottom sheets, food cards, buttons, filter chips, search fields, dashboard, analytics and history entries, assistant messages, typing dots, skeletons, toasts.

Added or changed:

- Short entrance for field errors, the assistant and pantry error banners and the Profile cards.
- The Dashboard stagger is shorter: the last area now finishes in 0.8s (was 1.1s). Controls stay usable while it runs.
- With reduced motion, animation delays are now zero as well, so staggered cards no longer stay invisible for up to 0.6s. Measured: every listed element moves for 0.01ms.

## Accessibility

Fixed:

- On phones and landscape screens, a control reached with Tab could sit hidden under the bottom bar or header (21 of 60 page and size runs). Scrolling now leaves room for both: 60 of 60 runs, 5516 focus stops, none hidden.
- Contrast below 4.5:1: the dark assistant card on the Dashboard (text as low as 1.2:1 over its highlight by the first measurement, 3.0:1 by the corrected one), avatar initials (4.1:1) and counts on selected filter chips (4.2:1).
- The orange for wasted food in charts and rankings is darker (2.6:1 to 3.4:1 against the cards).
- Pantry had no heading level between the page title and food names.
- Closed dialogs pointed at a title that was not there.

Checked on every page at 1440 and 390px wide:

| Check | Result |
| --- | --- |
| Text contrast (3487 text elements, worst background behind each) | none below AA; lowest 3.7:1 on large text |
| One main landmark, one h1, heading order, image and icon alternatives, field labels, duplicate ids, chart text alternatives | no findings |
| Controls without an accessible name (Chromium accessibility tree) | none |
| Tab through each page: visible focus, not off screen | no findings |
| Dialogs: named, focus moves in, stays in, Escape returns it; menus: arrows and Escape; panel state; errors announced | 40 of 40 |
| Targets under 24px (from the 8L page and dialog audits) | none |

Contrast of other colours (ratio): body text on cards 11.7, muted text on the page 6.8, primary button 5.1, danger button 5.4, error text 6.0, warning text 6.3, field outline 3.8, focus ring 6.1 to 7.5, consumed bars 3.1, wasted bars 3.4.

Expiry and consumed or wasted states are written in words with an icon, not shown by colour alone.

## Files

`styles/base.css`, `styles/ui.css`, `pages/Dashboard.css`, `pages/Analytics.css`, `pages/Pantry.jsx`, `components/ui/Modal.jsx`, `components/dashboard/chartColors.js`.

## Final run

On the final code: Playwright Chromium 137 of 137, frontend unit 338, backend 125, page suites 868, scanner suites 1614, real-server browser checks 74 (isolated database). Build passes. ESLint: the 4 errors from before Phase 8. `backend/` is byte for byte what it was before 8L (59 entries compared by hash).

In landscape phones the bottom tabs show icons only; their names remain available to assistive technology.

## Outstanding

- Not tested: screen readers (NVDA, VoiceOver, TalkBack), Windows high contrast, 200% and 400% text zoom beyond the narrow-screen checks, Safari, Firefox, physical devices.
- The amber status stripe is 1.7:1; it only repeats the written status beside it.
- Donut slices are highlighted on hover only; their values are always listed in the legend and data table.
