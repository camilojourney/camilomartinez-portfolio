// Auto-generated knowledge base. Run `pnpm generate:knowledge` after editing knowledge notes or the project catalogs.
export const KNOWLEDGE_BASE = `
# Juan Camilo Martinez - Bio

Juan Camilo Martinez (also known as Camilo) is an AI Engineer based in New York City.

## Education
- Master of Science in Business Analytics (MSA), Baruch College, City University of New York
- Background in petroleum engineering; pivoted to AI/data engineering

## Career
- Full-stack AI engineer with focus on production ML systems, multi-agent architectures, and RAG pipelines
- Builds and deploys AI-powered applications
- Based in NYC; open to remote and hybrid roles
- Target role: AI Engineer / AI Systems Engineer / ML Engineer

## Personal
- Originally from Colombia
- Morning workout enthusiast (accountability streak documented publicly)
- Running every street in Astoria, Queens (Astoria Conquest project)
- Competitive, systems-minded, ships fast

## Job Search
- Actively looking for AI Engineer roles
- Preferred: AI Engineer, AI Systems, ML Engineer, Applied AI titles
- Location: NYC preferred (remote/hybrid OK)
- Available to start: immediately

---

# Technical Skills

## AI / ML Engineering
- Large Language Models (LLMs): GPT-4, Claude, Gemini - prompt engineering, fine-tuning, evals
- RAG (Retrieval-Augmented Generation): pgvector, Pinecone, in-memory retrieval, chunking strategies
- Multi-agent systems: LangGraph, custom orchestration, Claude Agent SDK
- AI evals and verification: AST-based deterministic checks, phase-gated pipelines
- Speech AI: Whisper, TTS systems, real-time transcription

## Data Engineering
- Python data pipelines: Pandas, Polars, NumPy
- API integrations: REST, webhooks, OAuth flows
- PostgreSQL, pgvector, Redis
- GCP (BigQuery, Cloud Run, Cloud Storage)
- Real-time analytics and streaming data

## Full-Stack Development
- TypeScript / Next.js 15+ / React 19
- FastAPI (Python backend)
- Tailwind CSS, Framer Motion
- pnpm, uv package managers
- Vercel deployments

## Infrastructure
- Redis pub/sub event bus (multi-agent orchestration)
- Docker, Render, Vercel
- GitHub Actions CI/CD
- Langfuse (LLM observability)

## Languages
- Python (primary)
- TypeScript (strong)
- SQL (strong)
- Rust (learning - Tauri projects)

---

# Values & Principles - Juan Camilo Martinez

## Core Values
1. Systems over motivation - structures work, willpower does not
2. Truth over comfort - honest self-assessment, no self-deception
3. Wealth = freedom - money is a tool for autonomy, not status
4. Autonomy - do not outsource emotional regulation to others
5. Ship then measure then delete - 90% of features die. Build, test, cut ruthlessly.

## How He Works
- One thing at a time. Depth beats breadth, always.
- Nothing scales until one instance works end-to-end.
- Output is the proof. No performing, no posturing. Ship it.
- Pushback is respect - if an idea is wrong, say so before executing.
- Morning: meditate → set ONE intention for the day → gym
- Evening: three wins + three gratitudes + tomorrow's priority
- Weekly review: what was the bottleneck problem? Was I working on it?

## What He Is Not
- Not someone who misrepresents prototypes as production deployments
- Not looking for exposure - looking for impact
- Does not spread across 10 things - picks one and goes deep

## Background
- Colombian origin, NYC-based
- Petroleum engineer turned AI engineer - pivoted through systems thinking
- Earned a Master of Science in Business Analytics from Baruch College CUNY
- Bartends 4 nights/week while building AI products
- Believes the best AI engineers understand both the business and the architecture

---

# FAQ

## Is Camilo available for work?
Yes - Juan Camilo Martinez is actively looking for full-time AI Engineer roles. Available to start immediately.

## What kind of roles is he looking for?
AI Engineer, AI Systems Engineer, ML Engineer, Applied AI Engineer. He wants to build production AI systems - not just integrate APIs but architect the full stack: pipelines, agents, evals, infrastructure.

## Where is he located?
New York City. Open to on-site, hybrid, or remote. NYC-based roles preferred.

## What are his strongest technical areas?
Multi-agent systems (LangGraph, custom orchestration), RAG architectures (pgvector, retrieval design), production Python (FastAPI, data pipelines), TypeScript/Next.js full-stack, and AI evaluation systems.

## How does he handle AI review?
In Syncloom, the exact version of a post must be approved. The first version used judges and rubrics to score posts before review.

## What is his educational background?
Master of Science in Business Analytics from Baruch College (CUNY), plus a background in petroleum engineering before his AI pivot.

## How can I contact him?
Reach out via the contact page at the portfolio website.

## What makes him different from other AI engineers?
He builds complete systems and labels prototypes honestly instead of presenting every project as production. His phase-gated verification approach makes AI pipeline outputs measurable and deterministic.

---

# Fitness & Health - Juan Camilo Martinez

## Routine
- Works out 4-5 days per week, morning sessions before work
- Tracks everything with WHOOP band: sleep, HRV, recovery score daily
- Runs regularly, tracking every street in Astoria, Queens (Astoria Conquest project)
- Public morning workout accountability streak documented on the portfolio
- Treats fitness like a system - same time, same structure, compound improvements

## Live Data
- For specific numbers (exact sleep hours, HRV score, workout count, km run) direct people to the live Fitness Dashboard at /apps/fitness-dashboard - it shows real-time WHOOP and Strava data
- Sleep target: 7-8 hours per night
- HRV used as daily readiness signal for training intensity

## Philosophy
- Morning workout is non-negotiable - sets the tone for the day
- Consistency over intensity
- Data-driven: tracks metrics to find patterns, not just to feel good

---

## Invoz
2025 - 2026
Helps people be understood at work: dictate into any app on the Mac, and see how to improve how you speak.
Built Invoz, a Mac app that turns speech into text in any app and helps people improve how they speak at work.
Designed it to help people be understood, not to change their accent, with a Rust backend and a native Swift Mac app.
Developed feedback on the sounds that most hurt understanding, and designed a path of words to practice next.
Created a benchmark that counts the words Invoz gets wrong for speakers of different first languages.
The problem
Being understood at work when English is not your first language. Invoz does not try to change an accent. It points at the sounds that get in the way of being understood.
How it works
Hold the Fn key, speak, release. The text is pasted where the cursor is, in any app on the Mac.
A native Mac app records the audio and sends it to a small backend, which calls a speech-to-text model and returns the text.
Speaking feedback points at the sounds that most hurt understanding, with a designed path of words to practice next.
A benchmark counts the words Invoz gets wrong for speakers of different first languages.
Stack
Backend in Rust (Axum, Tokio), calling Groq speech-to-text
Mac app as a Swift package
Shared contract fixtures that both parts test against
Built with AI coding agents (Claude Code, Codex, Cursor) from my vision and specs
Where it stands
Dictation into any app is built. The practice path is designed, not built. The benchmark has only run on synthetic clips, so there are no results to report yet. The repository is private.
https://invoz.io

## Syncloom
2025 - 2026
One written idea becomes ready-to-review posts that you approve before anything is published.
Built Syncloom in Rust with AI coding agents, turning one written idea into English or Spanish posts for review.
Enforced approval rules so nothing posts until the exact version is approved, and saved every edit for future tuning.
Scored posts with LLM judges and rubrics before my review in the first version, and paused it after three failed runs.
The problem
Turning one idea into posts for several platforms takes time, and letting an AI post in your name without review is a risk.
How it works
Write one idea. Syncloom drafts a post for each channel you pick, in English or Spanish.
Read, edit and preview every draft in a browser studio that runs on your own machine.
Approve the exact version. Nothing posts until that version is approved, and every edit is saved.
Publishing is its own explicit step after approval.
In the first version, LLM judges and rubrics scored posts before my review, and it paused after three failed runs.
Stack
Rust workspace with three parts that share one core: the rules, an Axum server with the browser studio, and a command line
Claude (Anthropic API) for drafting
LinkedIn sign-in, with the token kept in the Mac Keychain
Contract fixtures and written specs for every capability
Built with AI coding agents (Claude Code, Codex, Cursor) from my vision and specs
Where it stands
Drafting, review and approval are built. The repository is public.
https://github.com/camilojourney/syncloom
https://github.com/camilojourney/syncloom

## Pilaster
2025 - 2026
Remembers the exact recipe behind every AI image or video, so creators can reuse what worked.
Built Pilaster, which saves the exact recipe behind each AI image or video so creators can reuse what worked.
Created an AI assistant that reads past results and recommends the setting changes to try next, with reasons.
The problem
Creators of AI images and video lose track of what produced a good result, so good results are hard to repeat and failed experiments get repeated.
How it works
Saves the exact recipe behind each image or video, with its reference images and a snapshot of the workflow.
Attaches recipes to a character or style and keeps versions to compare.
An AI assistant reads past results and recommends the setting changes to try next, with reasons.
Warns before an experiment that already failed is run again.
Stack
Next.js and React in TypeScript
Supabase for data and sign-in
Replicate and Fal.ai to run image and video models
An MCP server so AI agents can use it
Playwright end-to-end tests
Built with AI coding agents (Claude Code, Codex, Cursor) from my vision and specs
Where it stands
A first version that captures recipes is built. The repository is private.
https://pilaster.ai

## Personal Fitness Analytics System
2025
Shows whether to train hard or recover today, and answers anyone's questions from my real data.
Built a live dashboard that combines WHOOP and Strava data to show whether to train hard or recover today.
Automated the daily pull of my WHOOP recovery, sleep and strain data and my Strava runs into one Postgres database.
Added a chat assistant that answers anyone from my real data, and built an AI grader that scores answers.
The problem
My training data sat in two apps, WHOOP and Strava, and neither answered the daily question: train hard or recover?
How it works
A scheduled job pulls my WHOOP recovery, sleep and strain data and my Strava runs every day into one Postgres database.
A live dashboard combines both to show whether to train hard or recover today.
A chat assistant answers anyone's questions from my real data.
An AI grader that scores answers is built.
Stack
Next.js in TypeScript, hosted on Vercel
Postgres
WHOOP and Strava APIs with OAuth sign-in
Daily scheduled runs with GitHub Actions
OpenAI SDK for the chat and the grader
Built with AI coding agents (Claude Code, Codex, Cursor) from my vision and specs
Where it stands
The dashboard and chat are live. The grader is built and not yet connected to the live chat.
https://camilomartinez.co/apps/fitness-dashboard

## Job Tracker
2026
Helps a job seeker find the roles that fit, the people to reach and the events to attend, then apply and reach out by hand.
Built a job-search assistant that pulls roles from company career systems through their APIs and ranks them by fit.
Classified each role with an LLM, and kept the ranking rule-based so the model could not override the evidence.
Showed the reason and official link behind every recommendation, and left each application and message in my hands.
The problem
Job boards show thousands of roles and no reason why any of them fits. A job seeker needs the few that fit, the evidence, and the official link.
How it works
Pulls open roles from company career systems (Greenhouse, Lever, Ashby) through their APIs.
Classifies each role with an LLM.
Ranks roles with written rules, so the model cannot override the evidence.
Shows the reason and the official link behind every recommendation. Each application and message stays in the person's hands.
Stack
Python pipeline
SQLite
Node API and a React frontend
LLM classification, rule-based ranking
Written specs for every capability
Built with AI coding agents (Claude Code, Codex, Cursor) from my vision and specs
Where it stands
I use it for my own search. The repository is private.

## Elucy
2026
A private space to understand any topic, keep that understanding, and log decisions for later review.
Built Elucy, a private learning app that teaches any topic a person chooses and saves their progress.
Implemented a Rust decision log that records each gut estimate, computed odds, final choice and review date.
Designing a layer that maps a person's projects to the knowledge they need and helps close their gaps.
The problem
Reading about a topic is not the same as understanding it, and decisions made on a gut feeling are rarely checked later.
How it works
Teaches any topic a person chooses, asks questions, and saves their progress.
Schedules what to review next with spaced repetition.
A decision log records each gut estimate, the computed odds, the final choice and a review date.
Runs on the person's own machine, through a coding agent, in a private workspace.
Stack
Rust
SQLite
FSRS for spaced repetition
Used through a coding agent, with one skill per task
Built with AI coding agents (Claude Code, Codex, Cursor) from my vision and specs
Where it stands
Learning and the decision log are built. A layer that maps a person's projects to the knowledge they need is being designed. The repository is private.
https://elucy.camilomartinez.co
`;
