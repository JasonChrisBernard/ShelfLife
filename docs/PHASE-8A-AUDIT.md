# Phase 8A audit: existing application and UI/UX

Recorded 15 December 2026 on `dev` at `272e36e` (read-only audit, approved by the project owner). The full interactive version is the Phase 8A Claude Doc; this file is the repository record.

## Summary

ShelfLife is functionally mature but visually still on the default Vite template. Phase 8 rebuilds the presentation layer on top of unchanged logic. About half of what the reference images show is backed by real data. Money saved, recipes, meal plans, reminders, nutrition, Apple sign-in and a voice microphone have no backend support and are omitted or deferred.

Recorded test baseline (Phase 7I): 516 distinct tests passed (278 frontend, 101 backend/API/MongoDB, 137 Chromium) plus 6 WebKit executions.

## Application inventory

React 19, Vite 8, React Router 7, Recharts (Dashboard only). 12 pages, about 30 components.

| Route | Page | Access | Contents |
| --- | --- | --- | --- |
| `/` | `Pantry.jsx` | Protected | Header, inline add form, status filter, food cards, expired table, action and AI review modals |
| `/use-first` | `UseFirst.jsx` | Protected | Use-first cards from `GET /api/foods/use-first` |
| `/dashboard` | `Dashboard.jsx` | Protected | Summary cards, expiry overview, consumed and waste analytics, waste-reason chart, insights |
| `/history` | `History.jsx` | Protected | Consumed and wasted summaries and history list |
| `/ai` | `AIChat.jsx` | Protected | Groq chat, quick questions, Markdown replies |
| `/scan` | `ScanFood.jsx` | Protected | Phase 7 automatic scanner (barcode, product, expiry), shared food draft, registration |
| `/login`, `/register`, `/verify-otp`, `/forgot-password`, `/reset-password/:token` | Auth pages | Public | Authentication forms |

The Food model has no price and no image field. `category` is free text with an empty default.

## Findings by section

| Section | Main problems | Direction |
| --- | --- | --- |
| Global base | Vite starter: fixed 1126px column, centred text, purple accent, system fonts, automatic dark mode, tab title `frontend` | Tokens, brand typography, light theme, new title and favicon (done in 8B) |
| Navigation | Single link row, no active state or icons, shown on auth pages, bare `+` | Sidebar, mobile bottom bar, top bar (8C) |
| Pantry | Add form competes with list, no search or sort, no category grouping | Chips, search, sort, glass item cards, side panel (8E) |
| Use First | Same card as Pantry, no urgency hierarchy | Urgency-ranked list (8F) |
| Dashboard | Long single column, emoji headings | Stat tiles, donut, waste trend, AI card (8D) |
| History | No filters | Filterable timeline (8H) |
| AI assistant | Basic bubbles | Glass chat, suggestion chips, pantry panel (8J) |
| Scanner | Visually separate; 18 inline styles; CSS in 8 files | Token restyle only (8G) |
| Auth | Generic forms | Split layout with imagery (8K) |
| Modals | No shared primitive | `Modal` primitive (8B) adopted in 8F and 8H |

## Reference elements mapped to real data

- **Supported now:** total, use-first and expired counts; consumed and wasted counts and waste reasons; scanner modes; AI chat and quick questions; expiry status pills; edit, consume and waste actions; quantity stepper; user menu.
- **Derive on the client:** expiry donut, category chips with counts (needs normalisation and an "Uncategorised" group), pantry search and sort, usage and waste trends from history dates, waste in kg only where `weight` and `measurementUnit` exist, category illustrations instead of photos, initials avatar.
- **Omit or defer:** money saved (no price), recipes and meal plan, reminders and notification bell, kcal and nutrition, voice microphone (Phase 9), Help and Support, Apple sign-in, Google sign-in (packages installed but no route, controller or button).
- **Approved decisions (8A to 8B):** light theme only; inline SVG icons; self-hosted Plus Jakarta Sans; separate `/analytics` page in 8I; simple Profile page in 8K; no non-functional Google button; no onboarding carousel.

## Test-selector contract

Keep these names, or update the tests in the same subphase: classes `.scan-page`, `.scanner-camera`, `.scanner-toolbar`, `.scanner-mode-list`, `.scanner-mode-card`, `.scanner-feedback`, `.scanner-analyzing`, `.food-draft__modes`, `.food-draft__recommended`, `.food-draft__optional`, `.food-draft__missing`, `.food-draft__details`, `.food-card`, `.add-food-section`; headings "Food Recognized", "Unknown Product", "Lookup Unavailable", "No Food Detected"; routes `/scan?autoCapture=1` and `/scan?manualScan=1`; about 291 `getByRole`, 26 `getByLabel` and 12 `getByText` queries.

## Subphase plan

| Phase | Scope |
| --- | --- |
| 8B | Design tokens, global glass background, typography, icons, UI primitives, favicon and title, dev-only preview |
| 8C | App shell: sidebar, bottom bar, top bar, auth layout, branded loading |
| 8D | Dashboard |
| 8E | Pantry and inventory |
| 8F | Use First and expiry intelligence |
| 8G | Add food, barcode and AI scanner (styles only) |
| 8H | Consumption, waste and history |
| 8I | Analytics page |
| 8J | AI chatbot |
| 8K | Authentication, profile |
| 8L | Mobile and tablet responsiveness |
| 8M | Animations, interactions, accessibility |
| 8N | Performance and regression testing; remove `legacy-compat.css` and remaining `App.css` |
| 8O | MongoDB Atlas |
| 8P | Vercel deployment |
| 8Q | Production testing and final review |

## Risks

- Scanner regression (8G): restyle through tokens only; run all Chromium and WebKit scanner tests.
- Backdrop blur cost on low-end phones: blur only on a few large surfaces and never over live video; solid fallback.
- Contrast on translucent cards: body text forest green on at least 72% white; verify 4.5:1.
- Deployment (8O, 8P): the session cookie in `app.js` is hard-coded `secure: false, sameSite: "lax"` and CORS origins are a fixed list; the Express server needs a host or adapter; the frontend calls a relative `/api`; `public/wasm` MIME types need checking on Vercel.
- Backend hygiene (not Phase 8 UI): `react-markdown` is listed in backend dependencies; `README.md` has no setup instructions.
