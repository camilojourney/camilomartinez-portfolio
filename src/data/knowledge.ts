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
Built Invoz, a Mac app that turns speech into text in any app and helps people improve how they speak at work.
Designed it to help people be understood, not to change their accent, with a Rust backend and a native Swift Mac app.
Developed feedback on the sounds that most hurt understanding, and designed a path of words to practice next.
Created a benchmark that counts the words Invoz gets wrong for speakers of different first languages.
https://invoz.io

## Syncloom
2025 - 2026
Built Syncloom in Rust with AI coding agents, turning one written idea into English or Spanish posts for review.
Enforced approval rules so nothing posts until the exact version is approved, and saved every edit for future tuning.
Scored posts with LLM judges and rubrics before my review in the first version, and paused it after three failed runs.
https://github.com/camilojourney/syncloom

## Pilaster
2025 - 2026
Built Pilaster, which saves the exact recipe behind each AI image or video so creators can reuse what worked.
Created an AI assistant that reads past results and recommends the setting changes to try next, with reasons.
https://pilaster.ai

## Personal Fitness Analytics System
2025
Built a live dashboard that combines WHOOP and Strava data to show whether to train hard or recover today.
Automated the daily pull of my WHOOP recovery, sleep and strain data and my Strava runs into one Postgres database.
Added a chat assistant that answers anyone from my real data, and built an AI grader that scores answers.
/apps/fitness-dashboard
https://github.com/camilojourney/camilomartinez-portfolio

## Job Tracker
2026
Built a job-search assistant that pulls roles from company career systems through their APIs and ranks them by fit.
Classified each role with an LLM, and kept the ranking rule-based so the model could not override the evidence.
Showed the reason and official link behind every recommendation, and left each application and message in my hands.

## Elucy
2026
Built Elucy, a private learning app that teaches any topic a person chooses and saves their progress.
Implemented a Rust decision log that records each gut estimate, computed odds, final choice and review date.
Designing a layer that maps a person's projects to the knowledge they need and helps close their gaps.
https://elucy.camilomartinez.co

## AI Advisory Board
Ask a business question and follow a discussion between the sales, customer success and research directors.
Each director reviews the question from a different perspective before the board brings their recommendations together.
https://ai-advisor-board.vercel.app
https://github.com/Bench-amblee/ai-advisory-board

## Genpeli
Genpeli turns a longer video into shorter clips for a creator to review.
The editing pipeline transcribes speech, cuts clips and adds word-level captions.
https://editai.ai

## How I Built This Chatbot
A portfolio assistant answers questions about my work using project notes and a fitness snapshot when one is available.
A separate evaluation endpoint scores an answer. It is not an automatic grade on every conversation.
/about#chat-heading
https://github.com/camilojourney/camilomartinez-portfolio

## Focus Time
A desktop timer asks what you are working on and checks in during a focus session.
The session review collects check-ins and notes so you can look back at the session.
/apps/focus-time
https://github.com/camilojourney/Focusing-App

## Astoria Conquest
Explore which Astoria streets I have covered on runs.
The street map combines a base street network with recorded coverage. Selecting a run highlights its route.
/apps/astoria-conquest
https://github.com/camilojourney/camilomartinez-portfolio

## Accountability Partner
A weekly habit dashboard for workout, meditation and sleep routines.
The dashboard reads weekly summaries and shows an empty state when no records are available.
/apps/accountability-partner
https://github.com/camilojourney/camilomartinez-portfolio

## NLP Data Science
A research presentation on classifying pronunciation error severity in second-language speech.
The deck describes the supervised learning task, data and evaluation.
/nlp-presentation_final.html
https://github.com/camilojourney/pronunciation-error-detection

## HRV Research
A research report asks what drives heart rate variability.
Read the research question, data sources and analysis in the original report.
/hrv-research.html
https://github.com/camilojourney/camilomartinez-portfolio

## Uber NYC · Spring 2025
Compare daily New York trip counts with weather and stock prices in a Plotly Dash dashboard.
The charts use the project’s daily trip, weather and stock datasets from spring 2025.
https://uber.camilomartinez.co
https://github.com/camilojourney/camilomartinez-portfolio
`;
