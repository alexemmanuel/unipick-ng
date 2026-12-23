# UniPick NG

Smart Nigerian University Brochure & Admission Intelligence Engine for JAMB/UTME and Direct Entry candidates. Built as a fast, responsive, offline-capable Progressive Web App (PWA) so students can evaluate eligibility, compare true first-year costs, check special waivers, and track admission deadlines even on low-bandwidth connections.

## Features

- **Clean Blank Start & Step-Gated 4-Step Matcher** — Starts at `0` / empty across JAMB score, UTME subjects, O-Level subjects/grades, and budget cap. Steps 2–4 stay locked until previous steps are complete (while letting users return to edit any unlocked step), and **Reset** restores the clean initial checklist without erasing saved bookmarks, comparisons, reminders, or added schools.
- **No-JAMB Route Mode** — Under Step 1, checking **Proceed to O-Levels without JAMB** locks Steps 1 and 2, moves straight to Step 3, and matches strictly on O-Levels and budget against institutions offering non-UTME entry routes (Foundation, Pre-Degree, JUPEB/IJMB, Part-Time, or Distance Learning).
- **Rescue My Slot (Change-of-Course / Institution Engine)** — Available as a tab on the results screen next to **All**. Uses the candidate's existing JAMB score, 4 UTME subjects, and O-Levels to surface high-value backup courses and lower-competition schools requiring zero UTME subject changes.
- **WhatsApp-Ready Parent Brief** — Tucked inside every match card, course detail card, and the comparison view (**Parent Brief** / **Generate Parent Summary**). Copies or opens WhatsApp with a structured summary covering Merit/Catchment quota status, zero O-Level/UTME trap verification, Post-UTME targets, and itemized Year 1 costs (tuition, acceptance, hostel/off-campus rent, 9-month living estimate, and form fee).
- **RAG Assistant Chatbot** — Compact floating robot assistant that answers brochure questions and runs app actions (entering scores, UTME subjects, O-Levels, budget filters, navigation, bookmarks, comparisons, and resets). Starter prompts ask the user for their own values rather than injecting hardcoded scores. Runs live via `POST /api/chat` on full-stack hosts and falls back automatically to deterministic client-side Brochure RAG offline or on static hosts.
- **Two-Tier Cut-Off Distinction** — Separates the national JAMB minimum floor (`150` for Universities, `100` for Polytechnics & COEs) from each school's internal floor and departmental cut-off, with quick switching to Polytechnic/COE routes for scores in the `100–149` range.
- **Direct Entry (DE) Mode** — Switch seamlessly between `UTME` and `DIRECT_ENTRY` (`A-Level / JUPEB`, `IJMB`, `ND Upper/Lower Credit`, `NCE`, `First Degree`) to filter programs and view DE-specific requirements.
- **University-Specific Aggregate Calculators** — Automatically applies school-specific aggregate formulas blending UTME, Post-UTME screening, and O-Level point scales where applicable.
- **Subject Trap Detection & Special Waivers** — Flags missing/duplicate UTME subjects, D7/E8/F9 O-Level grades, and highlights IBASS-style **Special Considerations / Waivers** on course detail screens.
- **Ownership & Guided Filtering** — Differentiates **Federal**, **State**, and **Private** institutions across all views, with quick guidance shortcuts (*Safest eligible*, *Lowest cost*, *Fastest calendar*) for undecided candidates.
- **Add Any Nigerian School + Live Web Breakdown Lookup** — Includes a quick-picker covering 98+ additional accredited Nigerian institutions plus a **Look up real breakdown** action (`POST /api/lookup-university`) powered by server-side Gemini search grounding. Missing or unverified fields default to blank/unverified rather than placeholder estimates.
- **Auto-Sync JSON Feed** — Ships with a built-in feed at `/data/universities.json` (40 institutions, 220 courses across all 6 geopolitical zones) and supports importing/exporting standardized JSON envelopes or pointing auto-sync to a custom remote feed URL.
- **Offline-First PWA & Persistence** — Installable PWA with the `U` app icon (`icon.svg` + maskable/standard PNG icons), Workbox caching via `vite-plugin-pwa`, and local persistence in IndexedDB with `localStorage` fallback.
- **Light & Dark Mode** — Complete dual-theme support with accessible contrast and tabular numerals.

## Built-In Dataset Summary

- **40 built-in institutions** (**23 Federal**, **11 State**, **6 Private**)
- **34 Universities · 4 Polytechnics · 2 Colleges of Education**
- **220 courses** covering all 6 Nigerian geopolitical zones
- **98 additional quick-picker entries** in `src/data/nigeriaSchoolDirectory.ts`
- Active feed metadata in `public/data/universities.json` (`2026/2027 Cycle`)

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **PWA / Offline:** `vite-plugin-pwa`, IndexedDB + `localStorage` fallback
- **Backend Server:** Express (`server.ts`) mounting Vite middleware in development and serving `dist/` in production
- **Live AI & Lookup APIs:** `@google/genai` (server-side only, with Google Search grounding and function calling)

## Project Structure

```text
├── public/
│   ├── data/universities.json     # Minified built-in auto-sync JSON feed
│   ├── icon.svg / pwa-*.png       # App & PWA manifest icons
├── src/
│   ├── components/                # UI screens, AssistantChat, modals & 4-step EligibilityForm
│   ├── data/                      # Seed dataset, subjects & school quick-picker
│   ├── types/university.ts        # Shared TypeScript interfaces
│   ├── utils/                     # Matcher, Rescue engine, RAG, Parent Brief share, storage & sync
│   ├── App.tsx                    # App shell, routing state, assistant action execution & layout
│   ├── index.css                  # Tailwind v4 theme & slider styles
│   └── main.tsx                   # React entrypoint & service worker registration
├── .github/workflows/             # GitHub Pages static deployment workflow
├── server.ts                      # Express server + POST /api/chat & POST /api/lookup-university
├── vite.config.ts                 # Vite + subpath-safe PWA/Workbox configuration
└── .env.example                   # Environment variable template
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values (note: `GEMINI_API_KEY` is only needed for the live web lookup endpoint; the brochure, matcher, compare matrix, deadlines, and offline feed work without it):
   ```bash
   cp .env.example .env
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   The Express + Vite server runs on `http://localhost:3000`.

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite development server on port 3000 (`tsx server.ts`) |
| `npm run build` | Builds the production SPA and service worker into `dist/` |
| `npm run start` | Runs the production server (`node server.ts`) serving `dist/` and `/api/*` |
| `npm run preview` | Previews the built static `dist/` output via Vite |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes `dist/` and `server.js` |

## Environment Variables

Defined in `.env.example`:

- `GEMINI_API_KEY` — Server-side API key used exclusively by `server.ts` for `POST /api/chat` and `POST /api/lookup-university`. Never exposed to the browser.
- `APP_URL` — Hosted application URL (injected automatically in AI Studio deployments).
- `VITE_BASE_PATH` — Optional public base path for subpath static hosting (defaults to `/`; GitHub Pages workflow sets `/<repo-name>/`).

## API Endpoints

### `POST /api/chat`

Powers the floating RAG assistant using client-retrieved brochure context, current profile state, and Gemini tool/function calling to return grounded replies plus typed app actions (with automatic offline fallback to `src/utils/rag.ts` when unavailable).

### `POST /api/lookup-university`

Searches live web sources via server-side Gemini grounding for an institution and optional target course.

**Request body:**
```json
{
  "universityName": "Achievers University, Owo",
  "courseName": "Nursing Science"
}
```

**Responses:**
- `200 OK` — Normalized breakdown (`foundedYear`, `ownership`, `category`, `state`, `city`, `zone`, `annualTuitionMinNgn`, `annualTuitionMaxNgn`, `acceptanceFeeNgn`, `formFeeNgn`, `hostelFeeNgn`, `generalJambMinimum`, `course`, and clickable `sources`).
- `400 Bad Request` — Missing or invalid `universityName`.
- `429 Too Many Requests` — Live search quota exhausted or rate-limited.
- `502` / `503` — Search service unavailable or `GEMINI_API_KEY` not configured.

No placeholder or fabricated figures are returned on error.

## Deployment Modes

- **Full-Stack Host (AI Studio Publish, Render, Railway, etc.):** Runs `npm run build` and `npm start` (`node server.ts`) with `GEMINI_API_KEY` set. Enables live AI chat, live web university lookup, and full offline PWA functionality.
- **Static Host (GitHub Pages via `.github/workflows/deploy-pages.yml`):** Serves the built SPA with relative asset paths (`VITE_BASE_PATH=./`, e.g. at `/unipick-ng/`). All matching, No-JAMB mode, Rescue My Slot, Parent Brief, Explorer, Deadlines, Compare, manual school entry, and the offline Brochure RAG assistant work fully without a server; live `/api/chat` and `/api/lookup-university` require a backend host.

## JSON Feed & Auto-Sync Format

The app automatically loads and syncs `/data/universities.json` (or any valid remote feed URL configured in the Data & Sync modal). Custom JSON imports accept either a raw `University[]` array or the standardized envelope:

```json
{
  "version": "2026-27.40.n252cz",
  "verifiedCycle": "2026/2027 Cycle",
  "updatedAt": "2026-12-21T11:55:22.613Z",
  "recordCount": 40,
  "universities": []
}
```

User-added custom schools are stored separately from the base feed so auto-sync updates never overwrite them.

## Disclaimer

Tuition fees, cut-off marks, screening formats, and application deadlines change every admission cycle. Always confirm final figures and closing dates on each institution's official admissions portal and the official JAMB IBASS brochure before making payment or locking your JAMB choices.
