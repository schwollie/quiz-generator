# Quiz Generator — Requirements

Product specification for implementation agents. This document captures all agreed design decisions from the planning phase.

---

## 1. Vision & UX

### Goal

A playful web app for creating and taking AI-generated quizzes. Users can build personality quizzes (with outcome wheels) or knowledge/trivia quizzes on any topic. The app should feel fun and animated — inspired by [Wahl-O-Mat](https://www.wahl-o-mat.de/) and similar interactive quiz experiences — **not** earnest, corporate, or boring.

### UX principles

- Bold colors, gradients, subtle CSS/Framer Motion animations on transitions
- Large emoji as primary category visuals; Lucide icons as fallback
- Question cards should feel tactile (slide/fade between steps)
- Results screen is a celebration — primary outcome + detailed description + visual wheel (personality mode)
- Mobile-friendly; works without login

### Out of scope for initial setup (already done)

- Repo scaffold, welcome page, Docker skeleton, reverse-proxy hook
- This document

---

## 2. Hosting & deployment

| Item | Value |
|------|-------|
| Repo path | `~/quiz-generator` |
| Public URL | `https://quiz.{PUBLIC_DOMAIN}` |
| Reverse proxy | Shared Caddy in `~/reverse-proxy` |
| Docker network | External `proxy` (must exist before app deploy) |
| App container | `quiz-app` — exposes `:3000` internally only |
| DB container | `quiz-db` — Postgres 15 |
| Local DB admin | `127.0.0.1:5433` (avoids conflict with vocab-learning on `:5432`) |

### Deploy order

1. `cd ~/reverse-proxy && ./deploy/restart.sh`
2. Copy `.env.example` → `.env`, fill secrets
3. `cd ~/quiz-generator && ./deploy/restart.sh`

---

## 3. Access control

- **No authentication** — no Clerk, no user accounts
- **Anonymous play** — anyone with a quiz link can take it
- **Nickname required** — prompt for nickname at quiz start (stored with attempt)
- **Creation guard** — global secret in `.env`:

  ```
  CREATE_SECRET=long_random_string
  ```

  Creation wizard only accessible at `/create?key={CREATE_SECRET}`. Middleware or page guard validates the key; invalid/missing key shows access denied (not the wizard).

  **Note:** Query-string secrets may appear in server logs and Referer headers. Acceptable for personal server; optional future upgrade: set HTTP-only cookie on first valid visit.

---

## 4. Quiz types (equal modes)

User selects at creation time:

### 4.1 Personality / outcome mode

Example: "Which animal am I?", "What's your vibe?"

- Gemini generates **outcome categories** (e.g. Wolf, Dolphin, Sloth)
- Each question option has **hidden weights** toward categories
- Final result: primary outcome label + long description explaining why
- **Result wheel**: radial/spider chart showing 0–1 score per category direction
- Categories include `emoji` + `iconName` (Lucide) for visuals

### 4.2 Knowledge / trivia mode

Example: "How well do you know 90s hip-hop?"

- Questions have correct answers (or best-answer scoring)
- Final result: score (e.g. 7/10) + fun tier label from pre-generated copy (e.g. "Certified Boom Bap Scholar")
- No outcome wheel required (optional simple bar/score display)

---

## 5. Creation wizard

Guarded route: `/create?key=...`

### Steps

1. **Topic** — free text (e.g. "Which animal am I", "European capitals")
2. **Tone / mode** — one of:
   - `earnest` — straightforward, informative
   - `funny` — humorous questions and copy
   - `custom` — user describes tone in words (e.g. "romantic and sexy", "chaotic meme energy")
3. **Question count** — integer 1–20
4. **Quiz type** — `personality` or `trivia`
5. **Outcome hint** (optional) — describe desired result format (e.g. "You are … with traits …"). If omitted, Gemini infers from topic + type.
6. **Visibility** — `private` (link-only) or `public` (listed on browse + recent feed)
7. **Generate** — single Gemini call → save to DB → show share link

### Post-creation

- Creator sees share URL (short slug, e.g. `/q/abc123`)
- **No further API calls** for this quiz — all text, questions, weights, and result templates are persisted

---

## 6. Gemini integration

### Cost rule (critical)

- **Exactly 1 Gemini API call per quiz creation**
- **Zero API calls** when browsing, playing, or viewing results
- Optional: fallback model on primary failure (still counts as creation attempt; do not retry endlessly)
- **No image generation API** — not available on free tier

### Client pattern

Reuse fetch + JSON schema approach from `vocab-learning/src/lib/lexicon/gemini/client.ts`:

- `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-2.5-flash`), `GEMINI_MODEL_FALLBACK` (default `gemini-2.5-flash-lite`)
- `responseMimeType: "application/json"` with strict `responseSchema`

### Prompt inputs

- Topic, tone (earnest/funny/custom text), question count, quiz type, optional outcome hint
- Instruction: tone must strongly influence question wording and result copy (funny → funny; custom "sexy" → romantic/suggestive but not explicit)

### Response schema (outline)

```json
{
  "title": "string",
  "description": "string",
  "quizType": "personality | trivia",
  "tone": "string",
  "questions": [
    {
      "id": "string",
      "type": "mcq | yes_no | scale | slider | multi_select",
      "prompt": "string",
      "options": [
        {
          "id": "string",
          "label": "string",
          "weights": { "categoryId": 0.0 },
          "isCorrect": true
        }
      ],
      "scaleMin": 0,
      "scaleMax": 10,
      "scaleLabels": { "min": "string", "max": "string" }
    }
  ],
  "outcomeCategories": [
    {
      "id": "string",
      "label": "string",
      "emoji": "🐺",
      "iconName": "PawPrint",
      "shortDescription": "string",
      "longDescriptionTemplate": "string"
    }
  ],
  "triviaTiers": [
    {
      "minScore": 0,
      "maxScore": 10,
      "label": "string",
      "description": "string"
    }
  ]
}
```

**Question type notes:**

- `mcq` — single choice, 2–6 options
- `yes_no` — binary
- `scale` / `slider` — numeric input; map ranges to category weights in stored config
- `multi_select` — optional; multiple options each contribute partial weights
- Mix types within one quiz for variety

**Personality mode:** `outcomeCategories` required; each option has `weights` per category (0–1 contribution).
**Trivia mode:** options have `isCorrect`; `triviaTiers` for result copy.

### Icons

Gemini returns `emoji` (display prominently) + `iconName` (PascalCase Lucide icon name). Render logic:

1. Show large emoji if present
2. Fallback: resolve `iconName` → `lucide-react` dynamic import or static map
3. Unknown icon → generic `Sparkles` or `CircleHelp`

---

## 7. Play flow

Route: `/q/{slug}`

1. Load quiz from DB (no Gemini)
2. Prompt for **nickname** (required to start)
3. Show questions sequentially with animated transitions
4. Collect answers client-side
5. **Score locally** using stored weights / correct flags (no server AI)
6. Submit attempt to DB (nickname, answers JSON, computed result)
7. Show results page

### Scoring (personality)

- Sum weights per category across all answers
- Normalize to 0–1 per category for wheel display
- Primary outcome = highest-scoring category
- Fill `longDescriptionTemplate` with category-specific copy from DB (may include placeholders filled client-side or pre-expanded at creation)

### Scoring (trivia)

- Count correct answers
- Match score to pre-generated tier label/description

---

## 8. Results display

### Personality mode

- Hero: "You are {label} {emoji}"
- Long description paragraph
- **Wheel / radar chart**: all categories on axes, user position 0–1 on each spoke
  - Consider Recharts `RadarChart` (already used in vocab-learning) or custom SVG
- Share button (copy link)

### Trivia mode

- Score fraction and percentage
- Tier label + fun description from `triviaTiers`
- Optional: show which questions were wrong (if stored)

---

## 9. Sharing & discovery

| Visibility | Behavior |
|------------|----------|
| `private` | Accessible only via direct link `/q/{slug}`; not listed |
| `public` | Listed on `/browse` and "recent public quizzes" feed |

- Short URL slug (cuid or nanoid)
- No personal history without login — public feed shows public quizzes only
- Browse page: grid/list with title, description snippet, question count, created date

---

## 10. Suggested data model (Prisma)

Implementation phase — sketch for agent:

```prisma
enum QuizType { personality trivia }
enum QuizTone { earnest funny custom }
enum QuizVisibility { private public }
enum QuestionType { mcq yes_no scale slider multi_select }

model Quiz {
  id          String   @id @default(cuid())
  slug        String   @unique
  title       String
  description String
  topic       String
  quizType    QuizType
  tone        QuizTone
  customTone  String?
  visibility  QuizVisibility
  questionCount Int
  createdAt   DateTime @default(now())
  questions   Question[]
  categories  OutcomeCategory[]
  triviaTiers TriviaTier[]
  attempts    QuizAttempt[]
}

model Question {
  id       String @id @default(cuid())
  quizId   String
  quiz     Quiz   @relation(...)
  order    Int
  type     QuestionType
  prompt   String
  config   Json   // scale min/max, labels, etc.
  options  QuestionOption[]
}

model QuestionOption {
  id         String @id @default(cuid())
  questionId String
  label      String
  order      Int
  weights    Json?  // { categoryId: number }
  isCorrect  Boolean?
}

model OutcomeCategory {
  id                    String @id @default(cuid())
  quizId                String
  label                 String
  emoji                 String
  iconName              String
  shortDescription      String
  longDescription       String
}

model TriviaTier {
  id          String @id @default(cuid())
  quizId      String
  minScore    Int
  maxScore    Int
  label       String
  description String
}

model QuizAttempt {
  id           String   @id @default(cuid())
  quizId       String
  nickname     String
  answers      Json
  result       Json     // computed scores, primary outcome, etc.
  createdAt    DateTime @default(now())
}
```

---

## 11. Environment variables

See `.env.example`:

| Variable | Purpose |
|----------|---------|
| `POSTGRES_*` / `DATABASE_URL` | Database |
| `PUBLIC_DOMAIN` | URL construction |
| `CREATE_SECRET` | Creation route guard |
| `GEMINI_API_KEY` | Quiz generation |
| `GEMINI_MODEL` / `GEMINI_MODEL_FALLBACK` | Model selection |

---

## 12. Animation & libraries

- Phase 1 (setup): CSS animations only (`fade-slide-up`, `float`)
- Implementation: consider **Framer Motion** for question transitions and result reveals
- Charts: **Recharts** for radar/wheel (consistent with vocab-learning)

---

## 13. Testing

- Unit tests in `tests/lib/` for: scoring logic, Gemini response parser, slug generation
- No E2E required initially
- `npm run ci` = lint + test + typecheck + build

---

## 14. Implementation checklist (next agent)

- [ ] Prisma models + migration
- [ ] `lib/db/prisma.ts` singleton
- [ ] `lib/gemini/` — client, schema, prompt, parser
- [ ] `lib/quiz/` — scoring, types, creation/play actions
- [ ] Middleware or layout guard for `/create?key=`
- [ ] Creation wizard UI (multi-step form)
- [ ] Play flow UI (nickname → questions → results)
- [ ] Browse page with public quiz list
- [ ] Result wheel component
- [ ] Share link copy UX

---

## 15. References

- Deployment pattern: `~/vocab-learning`
- Reverse proxy: `~/reverse-proxy`
- Gemini client pattern: `~/vocab-learning/src/lib/lexicon/gemini/client.ts`
- Wahl-O-Mat UX inspiration: statement cards, swipe/click flow, results breakdown
