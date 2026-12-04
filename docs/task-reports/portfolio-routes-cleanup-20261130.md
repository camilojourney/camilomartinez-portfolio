# Portfolio routes cleanup (30 Nov 2026)

Built the 31 jobs from the owner's route review (52 rows keep live, 16 hide, 55 delete) on `fm/portfolio-routes-cleanup-20261130`, rebased onto `02278c5`.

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
| W-23 | No change needed: the assistant knows `src/data/profile.ts` and `src/data/board.json`, and neither names a deleted page. |
| W-24 | Tests and docs updated. The project visual baselines were stale before this branch and are recorded again. |

## Done by the chat branch

This branch was told to leave the chat alone. The chat branch (`fm/portfolio-chat-architecture-20261130`) landed first, and this branch is rebased onto it. It closed every chat row of the route review:

| Row | Decision | Result |
|-----|----------|--------|
| `/api/chatbot/context` | Lock | Deleted. The site assistant reads approved weekly figures from a view instead. |
| `/api/chat/evaluate`, `/api/chat/feedback`, `/api/chat/log` | Delete | Deleted. |
| `/api/cron/evaluate-chats` | Delete | Deleted. |
| `GlobalChatbot.tsx`, which linked `/projects/rag-system` | Remove the link | Component deleted. |

Brought in line after the rebase: the backend lock uses one `OWNER_ONLY` list for both branches' endpoints, the privacy policy describes the assistant as it works now (Groq only, nothing typed is kept, one cookie that counts questions), spec 008 and `.env.example` no longer name the deleted Social Media Pipeline routes or `/api/view-data`, and the unused `src/lib/api/config.ts` is deleted.

Left for the chat's owner: `docs/playbooks/development.md` and `specs/004-deployment-customization.md` still name the old chat keys (`AI_PROXY_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`). The assistant knows the six board projects only, not the nine on the second Work shelf.

## Kept as it is

Kept: src/app/api/cron/daily-data-fetch/route.ts ~ src/app/api/cron/strava-monday-sync/route.ts, because the shared dry-run block is older than this branch (it was paired with the deleted cron routes before) and both are ingestion routes this job does not change.
