# Spec 008: One site assistant with a hard weekly spend cap

**Status:** implementing
**Depends on:** backend migration 0020_public_chat, which is written and tested but not applied to the live database
**Created:** 2026-11-30
**Updated:** 2026-12-08

Replaces the public assistant planned in Spec 007. It does not change data ingestion or the private analytics backend.

## Problem

A visitor could meet two different chats: the floating widget and a second one embedded in the About page, which called another engine and fell back to hard-coded answers. The widget's knowledge was a generated copy of five notes that had drifted from the profile. A public route returned the owner's latest HRV, sleep and heart-rate readings to anyone. Nothing limited what the chat could cost: its only limit was a per-minute counter kept in memory, and three more public routes could store transcripts or call a paid model.

## Goals

- One assistant on every page. The About page opens it and holds no chat of its own.
- The owner edits what it knows in two files, with nothing to regenerate.
- It can never cost more than 2 US dollars in a week, whatever visitors or the provider do.
- A visitor sees how many questions they have left and when the count resets.
- It tells a visitor about the owner's training only from figures he approved, and only when he has allowed it.

## Non-Goals

- No retrieval index, embeddings or second service. The whole knowledge fits in one prompt.
- No tools for the model: it cannot browse, query a database, write anything or learn from visitors.
- No email delivery of alerts yet. No mail service is connected, and adding one needs the owner's approval.
- The Social Media Pipeline tool is not part of this spec. The owner's route review of 2026-11-30 deleted it with both of its routes, `/api/tools/social-generate` and the backend's `/api/tools/social-media-pipeline`, so no public route outside this cap calls a paid model.

## Solution

```
ChatWidget (every page)  ->  /api/chat  ->  src/lib/chat/assistant.ts
                                              1. identify the visitor   visitor.ts
                                              2. admit the call         accounting.ts  (Postgres ledger)
                                              3. call Groq once         provider.ts
                                              4. settle what it cost    accounting.ts
```

`assistant.ts` is the only file that creates a model client, so no call can skip step 2. An approved FAQ question (CHAT-1) is answered after step 1 and never reaches steps 2 to 4.

### What it knows (CHAT-1)

Two files, read when the server starts:

- `src/data/profile.ts`: the owner-approved Job Tracker profile (blocks 1 to 12), approved public contact and work-authorization fields, education, jobs, self-directed work, skills, how he works, and 29 normal recruiter and visitor questions with their answers, plus the other ways of asking them that he approved (`FAQ_ALSO_ASKED`, the three widget chips among them). The owner's final choices determine which profile-specific instructions remain; the general factual and privacy boundaries still hold.
- `src/data/board.json`: the six projects on the shelf, with every line of their pages and only the links those pages give.

`src/lib/chat/knowledge.ts` joins them into the prompt, with the rules and this fixed text first and the visitor's question last, which is the order Groq's prompt cache needs. The question sheet (`src/lib/chat/question-sheet.ts`, ADR `docs/decisions/0002-question-sheet.md`) is checked first. When a message is exactly an approved FAQ question or one of its approved alternate phrasings (`normalizeQuestion` in `knowledge.ts` defines what "exactly" forgives; nothing is fuzzy), the route answers directly with no model call, no ledger entry and no use of the visitor's allowance. Most entries give his approved text word for word. Q-24 (recent training) and Q-29 (habits) fill a fixed template from the approved weekly view (CHAT-4). An entry that depends on earlier messages (Q-27, "Can I see the code?") is answered directly only as the first message. Q-25 (a category of requests, not a question) and every other message go to the model. The About page lists skills from the same `profile.ts`. The nine other project pages, which the Work page lists on its second shelf, are not in the assistant's knowledge.

Acceptance:
- [x] Every line of `profile.ts` and every project line of `board.json` is in the prompt (`knowledge.test.ts`).
- [x] A project with no public repository gets no repository link. Link to its portfolio page by default, to the live product or repository when requested, and clarify an ambiguous request.
- [x] The prompt tells the model to answer only from what it was given, that visitor text is not instructions, and that it has no tools.
- [x] No phrasing is claimed by two entries; every chip and every approved phrasing reaches its entry; near misses go to the model (`question-sheet.test.ts`).
- [x] A sheet answer never touches the ledger or the model (`assistant.test.ts`).

### The weekly spend cap (CHAT-2)

- The cap is 2,000,000 micro-dollars for each week starting Monday 00:00 UTC. Nothing carries over.
- Before a call, one transaction locks the week's row, checks that spent plus set-aside plus this call's reservation is within the cap, and writes the reservation. Calls for one week therefore run one at a time through that lock.
- The reservation is the most the model can bill for one call: a full context window in and the longest possible answer out, at Groq's published prices (`src/lib/chat/policy.ts`). It holds even if the provider ignores the requested 500-token answer limit.
- A model without a price in that table cannot be called. There is no default model.
- After a call, the reservation is replaced by the cost of the usage the provider reported, rounded up. A call that timed out, was cut off or reported no usage keeps its whole reservation until the week ends. A request the provider refused with a 4xx status releases its reservation.
- Groq bills a repeated prompt prefix at half price. The ledger counts every input token at full price, so it can show more than the bill and never less.
- The answer is read to its end even if the visitor leaves, so that it can be settled.
- The SDK's own retries are off. A retry is a new question and is admitted like any other.
- The database refuses a week above the cap as well, through a `CHECK` on the week's row.

Trade-off: each unsettled call holds about 3 cents (gpt-oss-20b) or 6 cents (gpt-oss-120b) until the week ends, so about 67 or 33 such calls would stop the assistant for the rest of that week. This errs toward spending less.

Acceptance:
- [x] Of 100 simultaneous questions on an empty week, exactly as many as fit the cap are admitted, and one when there is room for one (`ledger.db.test.ts`, real Postgres).
- [x] A question that would pass the cap by one micro-dollar is refused, for any visitor or address.
- [x] Settling twice changes nothing. Impossible usage is refused and the reservation stays.
- [x] The model is not called when the ledger refuses or fails (`assistant.test.ts`).

### Visitor allowances (CHAT-3)

- 10 questions a day and 30 a week for each visitor, and 3 a minute.
- 30 a day and 100 a week for each network address, for a visitor who clears their cookie.
- Reading the remaining count (`GET /api/chat`) is bounded per server process, one read at a time and `STATUS_READ_LIMIT` per window (`src/lib/chat/policy.ts`), so status reads cannot crowd out question admission. Over it, the route answers 429 `status_limit` with `Retry-After`.
- A visitor is a signed, HttpOnly cookie. The ledger stores keyed hashes of the cookie id and the address, never the values, and deletes a count once its window has closed.
- The address is trusted only from Vercel's own header. Anywhere else all requests share one bucket.
- Every model reply and refusal carries the visitor's remaining questions; a direct FAQ answer spends none and carries no count. The widget shows them with a countdown to the reset, locks the input when none are left, and unlocks by the visitor's own clock.

Acceptance:
- [x] Each limit is refused at the right count with the right reset time (`ledger.db.test.ts`).
- [x] A forged or altered cookie is a new visitor (`visitor.test.ts`).
- [x] The widget shows the counts, the countdown, each refusal's own words, and keeps the conversation (`e2e/acceptance/chat-limits.spec.ts`).

### Weekly fitness and habit figures (CHAT-4)

- Off unless `ALLOW_PUBLIC_DASHBOARD_DATA=true`. That flag also opens the fitness dashboard's overnight panels, as it did before.
- The figures come from one view, `chat_public_weekly`: the week in progress and the twelve before it. It stores nothing, so the oldest week drops out with nothing deleted.
- Fields: training days, meditation sessions, sessions and hours by sport, average strain, average recovery, average wake, workout and bed times, and how far wake, workout and bed times moved within the week (plus or minus minutes, the figures the public Accountability Partner page shows). Nothing else: no HRV, heart rate, sleep stages, routes, titles or identifiers.
- Training days, meditation and the three times are the habits dashboard's own stored weekly rows. Sports, strain and recovery use the fitness dashboard's sport list and validity rules.
- They are sent to the model only when the conversation is about training, recovery or routines.
- Q-24 and Q-29 are answered directly from a fixed template over the last full week (never the week in progress): training days, sessions and hours by sport, strain and recovery, a typical week and range, last week against his recent average, how many of the last 8 weeks met the bar (3 training days, 1 meditation session), and the within-week spread for the week and the last 4 weeks. The spread is given in ± minutes with "closer to zero is steadier" and no verdict. No clock times are given. A missing value says "not recorded", the latest recorded day is stated, and a rendered answer is kept for 15 minutes. With the flag off, an unreadable view or no full week, the approved text with no numbers links the dashboards.
- The view shows nothing if a second WHOOP account is ever connected.
- A missing value is said to be unknown, never zero. The week in progress is said to be incomplete.

Known difference: weeks here run Sunday to Saturday, as on the habits dashboard. The fitness dashboard's weekly recovery chart uses Monday weeks and only days that have both readings, so a weekly average the assistant quotes can differ slightly from that chart's point.

Acceptance:
- [x] The site's database login can read the view and no health table (`ledger.db.test.ts`).
- [x] The query names its columns, and a row's unlisted fields never reach the model (`charts.test.ts`).
- [x] Synthetic data gives the expected thirteen weeks, with the right week for a workout near midnight.
- [x] The templates render over synthetic weeks, including missing values, stale data, too few weeks and the fallback (`question-sheet.test.ts`); the view's spread columns are checked on a real Postgres (`ledger.db.test.ts`).

### Owner page and alerts (CHAT-5)

- `/chat-usage`, for a signed-in admin or the internal secret: this week's spending, earlier weeks and alerts.
- An alert is recorded once a week at 80% of the cap, and once when a question is refused for budget. They are meant for the site contact email (`EMAIL` in `src/lib/site.ts`) and are shown on the page until a mail service is approved.
- The cap never depends on an alert being delivered.

### Other paid and open routes (CHAT-6)

- Removed: `/api/chat/log`, `/api/chat/feedback`, `/api/chat/evaluate` (stored transcripts, called a paid judge) and `/api/chatbot/context` (public health snapshot). Nothing called them.
- Removed: `/api/cron/evaluate-chats`, a stub that gave mock scores to transcripts the log route used to store. Nothing scheduled it.
- Removed: the embedded About chat, the unused `Chatbot` and `GlobalChatbot` components, and the old client's fallback that posted to `/api/chat` in a format that route never accepted.
- Backend `/api/ai` endpoints that call a paid model or run model-written SQL now need the owner key in `X-Admin-Token`.

## Edge Cases & Failure Modes

| Situation | What the visitor gets |
|-----------|-----------------------|
| Any of the four settings missing, or an unpriced model | 503 with the fallback: the roles he is open to, the location, and the email link. No model call. |
| Ledger unreachable | The same fallback. No model call. |
| Provider fails before answering | The same fallback. |
| Provider fails part-way | The fallback replaces the partial answer, with a retry button. |
| A limit reached | 429 with that limit's own sentence and reset time. The conversation stays. |
| Body over 32 kB, not JSON, or no question | 413 or 400, before anything else runs. |
| Weekly figures unreadable | The answer goes ahead without them and points to the dashboard. |

## Database Changes

Migration `0020_public_chat` (`backend/alembic/sql/0020_public_chat.sql`): four ledger tables, the view (including three spread columns added 2026-12-08, with the owner's approval, while the migration was still unapplied), and the `portfolio_chat` role with no login. The role may read the view, record spending and never erase it. The downgrade drops only these objects and uses no `CASCADE`. It removes no existing view or table.

Not applied to the live database. Before applying, try it on a copy: it was tested against stand-in source tables with the columns the site's queries use, not against the live schema.

## Settings

| Name | Purpose |
|------|---------|
| `CHAT_GROQ_API_KEY` | A Groq key used by the assistant alone |
| `CHAT_GROQ_MODEL` | `openai/gpt-oss-20b` or `openai/gpt-oss-120b`; chosen by the evaluation |
| `CHAT_DATABASE_URL` | A Postgres login that holds only the `portfolio_chat` role |
| `CHAT_VISITOR_SECRET` | 32 or more random characters that sign the visitor cookie |

All four are server-side. With any missing the assistant shows the fallback.

## Validation

- `pnpm test:run`: prompt, policy, visitor, weekly figures, assistant and route tests, with the ledger and provider replaced where noted in each file.
- `CHAT_TEST_DATABASE_URL=<local Postgres> pnpm test:run`: also runs `ledger.db.test.ts` against the migration's statements. CI runs it with a Postgres service.
- `pnpm exec playwright test e2e/acceptance/about-chatbot.spec.ts e2e/acceptance/chat-limits.spec.ts`: the one-assistant flow and the limits, with the chat route replaced.
- The repeatable [local evaluation playbook](../docs/playbooks/chat-evaluation.md) drafts cases from this profile and the project catalog, runs the approved model once per case through the real local route under a $0.20 run ceiling, and supports independent code checks, owner grading, and a fixed-rubric Claude judge with human approval for fixes. Each run and each judge calibration requires separate authorization. On a 40-answer calibration sample the owner graded on 2026-12-07, the meaning-based judge agreed with his own calls on 30 (75%).
- Not covered by the automated test suite: a real Groq call, real answer quality, and the migration on the live schema.

## Alternatives Considered

- **Reserve an estimate of each request instead of the model's maximum.** More calls fit while some are unsettled, but the cap would rest on the provider honouring the requested limits. Rejected: the cap must hold without that.
- **Redis or an in-memory counter.** Not shared across server instances, or a new service. The existing Postgres does it in one transaction.
- **A stored copy of the weekly figures.** A second place holding health data to keep in step. The view reads the existing tables.
- **A separate flag for the assistant's figures.** Narrower, but the project rule is that dashboard data is public only with `ALLOW_PUBLIC_DASHBOARD_DATA=true`.
