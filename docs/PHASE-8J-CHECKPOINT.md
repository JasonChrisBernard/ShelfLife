# Phase 8J checkpoint: AI assistant intelligence and redesign

17 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B to 8I work. Implemented and tested locally; **not committed**. Awaiting owner review at `http://localhost:5173/ai`.

## Scope

This is the first Phase 8 step that changes the server, and only the assistant's chat path: `aiController.js` (chat handler), two new service files, a new test file and a chat route in the test-only server. Food, history, expiry, scanner and login code, schemas, environment variables and the food recommendation endpoint are unchanged. Same Groq model and key; no new provider or dependency.

## Problems fixed in the old assistant

- It read only the latest 20 history entries, so "what do I waste most" could be wrong.
- Undated food sorted as the most urgent, and was described as "null days remaining".
- Each question was sent alone, so follow-ups such as "them" could not work.
- Unfinished (pending) registrations were included.
- Food names went into the instructions as plain text.

## Architecture

1. `POST /api/ai/chat` (signed-in only) validates `message` (1 to 1000 characters) and optional `history` (last 12 `user`/`assistant` turns, 2000 characters each).
2. The server loads this session user's pantry (pending excluded) and full history. The request cannot choose a user.
3. `services/assistantContext.js` turns them into compact facts: use first, expired, undated, most units held, history totals, last 30 days against the 30 before, most wasted and consumed foods and categories, waste reasons, recent entries, and foods used up.
4. `services/assistantChat.js` puts the facts in a delimited data block under fixed rules, adds the earlier turns, and calls Groq (20 s timeout, one retry).
5. The reply (capped at 4000 characters) returns with `links` chosen by fixed rules, never by the model.

### What reaches the model

Food name, brand, quantity, category group, storage location, expiry date, days remaining, status, and history name, action, units, date and waste reason. No ids, barcodes, provenance, email or account name. Text is stripped of line breaks, control characters and markup delimiters and cut at 60 characters. Long lists are capped (30 use first, 20 expired, 20 undated) and say how many are not listed. The recent chat turns are sent too.

Expiry days and status come from the existing `getExpiryInfo`. Totals use the Analytics definitions, and a test compares both on the same data. Category groups are mirrored from the Pantry, with a test keeping them equal.

### Conversation context

The browser keeps the conversation in memory and sends the last 10 answered turns with each question. The server stores nothing. The chat survives moving between pages; a reload, **New chat**, sign-out or another account clears it. Facts are rebuilt on every question, so pantry changes show in the next answer.

## API changes

`POST /api/ai/chat` accepts optional `history` and also returns `links`. Old `{ message }` requests still work. Errors: 400 invalid input, 401 signed out, 429 busy, 502 provider failure or empty reply, 503 not configured. Messages never include provider details, and logs record only the error type.

## Interface

- Own header, glass chat panel, user and assistant identities, typing indicator, message transitions.
- Six suggested questions (welcome screen, then a row above the box).
- Message box: Enter sends, Shift+Enter adds a line, 1000 character limit.
- Error card with **Retry**; the question is kept.
- Only the message list scrolls; a long reply starts at its first line; **Latest** appears when scrolled up.
- On wide screens a **Use first** panel from the existing endpoint; answers link to Use First, My Pantry, History or Analytics.
- While typing on a phone, the bottom bar and extras step aside.
- Links written by the model work only for this app's pages; images and raw HTML are not rendered.

The assistant has no way to add, edit, consume, waste or delete food. It points to My Pantry, where the app asks for confirmation. This is a choice to revisit if wanted: a button in the chat that opens the existing confirmation dialog would be a small follow-up.

## Files

Created: `backend/src/services/assistantContext.js`, `backend/src/services/assistantChat.js`, `backend/tests/assistant.test.mjs`, `frontend/src/pages/AIChat.css`, `frontend/src/utils/assistantStore.js`, `frontend/src/components/assistant/` (assistant, AssistantArt, ChatMessage, Composer, UseFirstPanel), `frontend/tests/assistantStore.test.mjs`.

Modified: `backend/src/controllers/aiController.js`, `backend/tests/support/browserServer.mjs`, `frontend/src/pages/AIChat.jsx` (rewritten), `services/aiService.js`, `components/layout/AppShell.jsx`, `components/layout/navConfig.js`, `components/dashboard/AiAssistantCard.jsx` (shares the artwork and now shows the first four suggested questions), `App.css` and `styles/legacy-skin.css` (old chat styles removed).

## Verification (actually executed)

- Backend tests 117 pass (16 new: facts, validation, user isolation, conversation turns, no writes, errors).
- Frontend unit tests 334 pass (6 new). Playwright Chromium 137 of 137. Build passes. ESLint: 4 errors, all from before Phase 8 (the two in the old chat page are gone).
- Assistant browser suite with a mocked API: 70 of 70, including 320 to 1920px with 125% and 150% zoom (emulated) and a shortened screen standing in for a phone keyboard (real phone keyboards resize differently).
- Page against the real chat handler on the isolated in-memory database, model replaced: 5 of 5.
- Live Groq model, a seven-question conversation on **made-up data** (not your records), repeated while adjusting the rules. The last run resolved "them" and "tomorrow", refused to mark milk consumed, said there was no chicken, warned off the expired ham, and did not obey an instruction planted in a food name. Earlier runs listed the expired ham first, and once misread "tomorrow"; both rules were tightened. Answers can still vary.
- Earlier suites: shell 152, Dashboard 81, Pantry 155, Use First 66, History 76, Analytics 73, dialogs 55, scanner 29.
- Not verified: Safari, Firefox, physical phones and their keyboards, screen readers, your own records, and model answers beyond that one conversation.

## Outstanding

- Model wording cannot be guaranteed. The safety rules are instructions to the model, not a filter on its answers.
- No per-user request limit on the chat (Phase 10).
- "Today" follows the server's clock, as expiry already does; check this when deploying (Phase 8P).
- "Too much" is judged by quantity only; ShelfLife has no usage rate or preferred stock level.
- Existing: the undefined `extractBarcodeDigitRegion` in `barcodeService.js` remains for separate approval.

## Recommended next step: Phase 8K (authentication, profile and settings), after approval.
