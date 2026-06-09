# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # start dev server at localhost:5173
npm run build      # tsc type-check + vite production build
npm run lint       # eslint
npx tsc --noEmit   # type-check only, no build
```

There are no tests. The build pipeline is `tsc -b && vite build` — TypeScript errors will fail the build.

## Architecture

**Browser-only app** — no backend. All job/resume state lives in `localStorage` under two keys: `jt_jobs`, `jt_resume`. The only outbound network calls are the CORS proxy (URL fetching) and the OpenRouter chat-completions endpoint (kit generation), both called directly from the browser.

**Environment:** `VITE_OPENROUTER_API_KEY` must be set in `.env` (gitignored — see `.env` for the placeholder). Restart `npm run dev` after editing `.env` since Vite only reads it at startup.

**Data flow:**
1. `App.tsx` owns the `Job[]` array, initialised from `localStorage` via `loadJobs()`. Every mutation calls `updateJobs()` which both sets React state and persists to `localStorage`.
2. `KanbanBoard` wraps everything in a `DndContext`. On `onDragOver` the job's `status` field is mutated immediately (so columns update live during drag). `onDragEnd` only handles same-column reordering.
3. Clicking a card opens `JobDetailModal`, which calls `onUpdate(job)` to propagate changes back up to `App`.

**Kit generation** (`utils/geminiKit.ts` — filename is legacy, logic is now OpenRouter):
- Calls OpenRouter's `https://openrouter.ai/api/v1/chat/completions` directly via `fetch`, using model `openai/gpt-oss-120b:free` and the key from `import.meta.env.VITE_OPENROUTER_API_KEY`.
- Request timeout is 180s — free-tier large models on OpenRouter queue and routinely take 1–2 minutes to respond.
- Does NOT use `response_format: json_object` (not all OpenRouter models support it); instead the prompt asks for raw JSON and the util strips markdown fences defensively before `JSON.parse`.
- Sends job page text (capped at 8000 chars) + resume text (capped at 4000 chars).
- Maps HTTP status codes to friendly errors: 401 (bad key), 402 (no credits), 429 (rate limit), 502/503 (model unavailable), plus network/timeout detection via `AbortSignal.timeout`.
- The resulting `Kit` object is stored inside the `Job` in `localStorage`.

**Job search** (`utils/jobSearch.ts` + `components/JobSearchView.tsx`):
- A "Search" tab in the header (alongside "Board") switches `App`'s `view` state between the Kanban board and `JobSearchView`.
- User enters a role; `searchJobs(role)` calls OpenRouter with model `deepseek/deepseek-v4-flash:free` and the same `VITE_OPENROUTER_API_KEY`, asking for a JSON array of `{ companyName, roleTitle, url, salaryRange?, summary? }`.
- ⚠️ Note: `deepseek-v4-flash:free` is NOT a web-browsing model — unlike Perplexity's `sonar` models, it cannot fetch live search results. Its output is generated from training knowledge, so company names, URLs, and "current" listings may be outdated, generic, or fabricated. Treat results as starting points/examples to manually verify, not a live job feed. Swap `MODEL` back to a Perplexity `sonar*` model in `jobSearch.ts` if real-time grounded search is needed.
- 120s timeout; same friendly HTTP-status error mapping pattern as `geminiKit.ts`, raised as `JobSearchError`.
- Each result card has an "Add to board" button: on click it tries `fetchJobPage(url)` to populate `rawPageText` (falls back to the AI-generated `summary` if fetching is blocked), then creates a `Job` with `status: 'listed'` via the same `onAdd` path as `AddJobModal`. Already-added results (by URL, checked against existing jobs and this session's additions) are disabled and marked "Added ✓".

**URL fetching** (`utils/fetchJobPage.ts`):
- Uses `https://api.allorigins.win/get?url=<encoded>` as a CORS proxy.
- Strips HTML via `DOMParser` then removes `script`, `style`, `nav`, `header`, `footer` nodes.
- Throws `FetchBlockedError` on non-200, timeout (12s), or empty response — callers show a manual-paste textarea in that case.

**Resume parsing** (`utils/parseResume.ts`):
- PDF: `pdfjs-dist` with a dynamic worker import — the worker URL is resolved via `import.meta.url` so Vite can bundle it correctly.
- DOCX: `mammoth.extractRawText` (browser build).
- Both are dynamically imported to keep the initial bundle small.

## TypeScript rules to know

`verbatimModuleSyntax` is enabled — event/type imports from `@dnd-kit/core` must use `import type` or inline `type` keyword. The build will reject value-position type imports.

`noUnusedLocals` and `noUnusedParameters` are on — remove or prefix with `_` any unused variables or the build fails.
