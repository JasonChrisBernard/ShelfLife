# Phase 8N tracker

Status key: Done, Blocked, Not done. Evidence is in [PHASE-8N-EVIDENCE.json](PHASE-8N-EVIDENCE.json); detail in [PHASE-8N-REPORT.md](PHASE-8N-REPORT.md).

| # | Item | Status | Note |
| --- | --- | --- | --- |
| 1 | Recover context, check git and boundaries | Done | `dev`, 8A to 8M complete, backend untouched |
| 2 | Baseline measurements | Done | One 338 KB script on every page |
| 3 | Route lazy loading and code splitting | Done | Login script 338 to 94 KB |
| 4 | Startup waterfall after lazy loading | Done | Page preloaded at startup, rendered without a second wait |
| 5 | Heavy scanner, analytics and assistant code | Done | Own chunks; scanner warmed on pointer intent |
| 6 | Unnecessary re-renders | Done | Pantry cards memoised: typing 246 to 129 ms |
| 7 | Duplicate API requests | Done | None in production (dev mode doubles by design) |
| 8 | Expensive lists | Done | History paged: 3.3 s to 1.0 s on 400 records |
| 9 | Charts and calculations | Done | Measured; chart library is the main remaining cost |
| 10 | Images and fonts | Done | No images; first paint about 80 ms; nothing to change |
| 11 | CSS duplication and unused styling | Done | About 1.5 KB unused; styles now split per page |
| 12 | Blur and animation cost | Done | No measurable cost; blur kept |
| 13 | Memory, listeners, timers | Done | Flat over 12 rounds, 0 timers |
| 14 | Camera cleanup | Done | 13 of 13 tracks ended |
| 15 | Unused dependencies | Done | Two unused, not in bundle, left for your decision |
| 16 | UI and UX consistency audit | Done | 264, 124 and 40 audit runs clean |
| 17 | Scanner regression | Done | 1,614 Chromium checks, 137 end-to-end |
| 18 | `extractBarcodeDigitRegion` | Done | Unreachable dead code; guard test added; removal awaits decision |
| 19 | Application regression | Done | See report |
| 20 | Responsive and cross-browser | Done | Chromium and WebKit; portrait and landscape |
| 21 | Firefox | Blocked | Not installed |
| 22 | WebKit end-to-end | Blocked | No camera API in that build |
| 23 | Keyboard, names, focus, contrast, motion, targets | Done | Automated only |
| 24 | Screen-reader validation | Not done | No screen reader available |
| 25 | Production build and preview | Done | Same suites pass on the preview |
| 26 | ESLint | Done | 4 older errors, none new |
| 27 | Git whitespace check | Done | 0 errors |
| 28 | Dev-only code absent from production | Done | Checked in the built files |
| 29 | Documentation | Done | Report, tracker, evidence, checkpoint, project status |
| 30 | Screenshots | Done | Desktop and mobile, ten pages each |
| 31 | Servers running | Done | 5173 and 5000 |

Failed: none. Pending: none. Blocked: items 21 and 22. Not done: item 24.
