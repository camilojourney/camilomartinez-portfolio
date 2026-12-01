# Portfolio routes cleanup (30 Nov 2026)

Built the 31 jobs from the owner's route review (52 rows keep live, 16 hide, 55 delete) on `fm/portfolio-routes-cleanup-20261130`, starting from `e32fb87`.

## Applied

| Jobs | What changed |
|------|--------------|
| W-01 to W-07, W-27, W-28 | Deleted the Apps index, Social Media Pipeline, Think Clear, Trading Bot, AI Content Creator, the RAG write-up, the AI trainer, the two test pages and the pages behind the old forwards. `/tools`, `/live-data` and `/whoop-dashboard` still forward. |
| W-08, W-09, W-11, W-14 | The Work page has a second shelf with every kept project. Data Analytics Portfolio joined the selected shelf. The sitemap reads the same two lists. |
| W-10 | The Accountability Partner card opens the habits board. Its old write-up address forwards there. |
| W-12, W-13, W-22 | About links the bookshelf. Contact has a Save my contact popup. The contact card has a moving background, a phone row and an email row. |
| W-15, W-16 | One contact email everywhere. The missing Windows download is gone. |
| W-17 | All fifteen project pages use one layout. |
| W-18, W-19 | Astoria Conquest is a finished experiment drawn from its final data files, with no map service. Its weekly job, Render entry and cron route are deleted. |
| W-20, W-21, W-25, W-26 | New privacy policy, terms, not found page and empty blog state. WHOOP sign-in and Strava connect accept only the owner. |
| W-29 | Deleted the API routes nothing calls. |
| W-30 | The backend AI endpoints and docs need the admin key. The analytics, integrations and tools routers are deleted. |
| W-31 | Deleted the weekly Notion sync. |
| W-23 | No change needed: the chat knowledge files name no deleted page. |
| W-24 | Tests and docs updated. The project visual baselines were stale before this branch and are recorded again. |

## Not done here

These touch the chat, which another branch is rebuilding. They are still open.

| Row | Decision | Why it waits |
|-----|----------|--------------|
| `/api/chatbot/context` | Lock | The chat route calls it over HTTP with no secret, so locking it needs a change to `src/app/api/chat/route.ts`. Until then it still returns the latest health numbers to anyone. |
| `/api/chat/evaluate`, `/api/chat/feedback`, `/api/chat/log` | Delete | Inside `src/app/api/chat/`. `/api/chat/evaluate` is still public and calls a paid model. |
| `/api/cron/evaluate-chats` | Delete | Part of the chat evaluation. |
| `GlobalChatbot.tsx` | Remove the link to `/projects/rag-system` | Chat component. Nothing renders it, so no visitor sees the link. |

## Kept as it is

Kept: src/app/api/cron/daily-data-fetch/route.ts ~ src/app/api/cron/strava-monday-sync/route.ts, because the shared dry-run block is older than this branch (it was paired with the deleted cron routes before) and both are ingestion routes this job does not change.
