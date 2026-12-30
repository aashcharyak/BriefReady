# BriefReady — Minimalist Client Brief Engine

Built by **Team COMMIT & CHILL** (Jainil Mehta, Aashcharya Kamble, Sanika Jadhav).

BriefReady turns messy client requests into an editable brief, deliverables checklist, and prioritized client questions—enforcing **"no proof, no Confirmed."**

---

## Backend, AI & Database (`server/`)

### AI Model & APIs
- **AI Model**: Google Gemini **`gemini-2.5-flash`** (structured JSON output via `@google/genai`, server-side API key only, pasted text wrapped as untrusted data)
- **Database & Auth**: **Supabase** (PostgreSQL with Row Level Security + JWT authentication via `@supabase/supabase-js`)
- **REST Endpoints**:
  - `GET /api/health` — Service, AI, and DB configuration status
  - `POST /api/analyze` — Accepts `{ "text": "..." }` (`20–10,000` chars) and returns `items` (`Confirmed` / `Unclear` / `Missing`), `vagueMatches`, `contradictions`, `questions`, and `checklist`
  - `POST /api/reply` — Tracks client replies and promotes `Unclear`/`Missing` points to `Confirmed` only when a verbatim quote exists in the reply
  - `GET /api/briefs`, `POST /api/briefs`, `DELETE /api/briefs/:id` — Authenticated brief history (RLS-enforced)

### Key Backend Libraries
- `express` — Node.js HTTP server & routing
- `zod` — Request bounds (`20–10,000` chars) and strict AI JSON schema validation
- `@google/genai` — Official Google Gemini SDK
- `@supabase/supabase-js` — Supabase Auth & PostgreSQL client
- `cors` — Configurable cross-origin allowlist (`CORS_ORIGIN`)
- `helmet` — HTTP security headers
- `express-rate-limit` — API rate limiting (`60` requests/min on `/api`)
- `dotenv` — Environment variable management
- `vitest` & `supertest` — Automated unit & API test suite

### Aashcharya Kamble's Contributions (AI, Backend & Database Lead)
- Built the Express backend in `server/` with `POST /api/analyze`, `POST /api/reply`, and `/api/briefs`
- Integrated Gemini Flash (`gemini-2.5-flash`) with Zod schema validation and deterministic fallback
- Implemented server-side quote verification (*"no proof, no Confirmed"*, case- and whitespace-insensitive)
- Built contradiction alerts (e.g., one-page vs. separate pages, urgency vs. complex scope, low budget vs. custom features) and reply tracking
- Added input length limits, rate limiting, `helmet`, `cors`, and zero-request-text server logging
- Designed the Supabase PostgreSQL schema (`briefs`, `brief_replies`) with Row Level Security policies and JWT auth middleware
- Wrote 12 Vitest unit & integration tests covering quote verification, Zod validation, contradictions, reply tracking, and API endpoints
