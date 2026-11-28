// Auto-generated knowledge base. Run `pnpm generate:knowledge` after editing knowledge notes or the project catalogs.
export const KNOWLEDGE_BASE = `
# Camilo Martinez
AI evaluation and implementation analyst who designs tests for AI workflows, measures their quality, and puts human review in the loop.
Open to AI evaluation, implementation and deployment roles, New York City or US remote.

---

# Background

## Education
- MS in Business Analytics, Baruch College, Zicklin School of Business, New York, Aug 2023 - Jun 2026. GPA 3.5/4.0.
- Coursework: Decision Modeling & Analytics, Big Data Technologies (streaming data pipeline on AWS), Data Visualization.
- BS in Petroleum Engineering, Universidad Industrial de Santander, Colombia, 2014 - 2021.
- CUNY Startups Accelerator, go-to-market startup program, Spring 2024.

## Jobs
- Co-Founder, CPS Technology, Jul 2021 - Apr 2023.
  - Ran the store and ads for a Mercado Libre computer-accessories business that reached about US$4K in monthly sales.
  - Tested products with small ad budgets before buying stock, and tracked margin and ad spend in Looker Studio.
  - Reported sales, margin and ad-spend data to his co-founder, who planned inventory and logistics from it.
- Data Research Analyst, Torre.ai, May 2020 - Feb 2021.
  - Cleaned and validated professional-profile data for a recruiting marketplace and analyzed how users behaved on it.
  - Contacted job seekers and employers on the platform, studied LinkedIn's recruiting model and proposed user-growth ideas.

## AI evaluation and implementation projects (self-directed), Sep 2023 - present
- Developed AI workflows and applications with evaluations, safeguards, observability and human review.
- Worked customer-facing with small family-run businesses, helping them adopt AI tools and organize their customer data.
- Wrote each project's documentation (vision and specs), directed AI coding agents to build it, and tested the result.
- These projects are his own work, not a job at a company. When asked about his experience, name the two jobs and the projects separately and give their dates.

---

# Skills

- AI: LLM evaluation, AI agents, prompt engineering, LangGraph, Langfuse, MCP, OpenAI API, Claude, Gemini, Hugging Face
- Build: Python, SQL, API integration, Rust, TypeScript and JavaScript with AI coding agents (Claude Code, Codex, Cursor)
- Data: Excel, Google Sheets, Tableau, Power BI, Looker Studio, pandas, Postgres, BigQuery, dbt, Airflow
- Cloud: AWS (S3, Lambda, Kinesis), Google Cloud Run, Vercel, Docker, Git
- Languages: English (Native), Spanish (Native)

The Rust, TypeScript and JavaScript in his projects were built with AI coding agents that he directs and reviews. Do not list any skill that is not on these lines.

---

# How he works

- He designs AI products and tests whether they work, with the pass rule set before the results come in, and says so when they do not.
- He writes each project's vision and specs, directs AI coding agents to build it, reviews what the agents produce and tests the result.
- He lets a workflow run on its own once it passes its tests, and keeps a person's approval on the steps where a mistake would matter. In Syncloom, nothing posts until the exact version is approved.
- He scores AI output with rubrics and LLM judges before human review, and reports what fails.

---

# FAQ

## Is Camilo available for work?
Yes. He is available immediately for full-time roles.

## What kind of roles is he looking for?
AI evaluation, implementation and deployment roles, such as AI Evaluation Analyst, AI Deployment Associate, AI Implementation Associate and AI Product or Solutions Analyst.

## Where is he located?
New York City. Open to on-site or hybrid roles in New York City, or remote roles in the US.

## What is he strongest at?
Designing tests for AI workflows, measuring their quality, and putting human review in the loop. He also maps a workflow into steps, connects the APIs and analyzes operating data in SQL and Python.

## How does he handle AI review?
In Syncloom, the exact version of a post must be approved before it can post. The first version used LLM judges and rubrics to score posts before his review.

## What is his educational background?
MS in Business Analytics from Baruch College, and a BS in Petroleum Engineering from Universidad Industrial de Santander.

## What did he do before AI?
He studied petroleum engineering in Colombia, worked as a Data Research Analyst at Torre.ai, then co-founded CPS Technology, a computer-accessories store on Mercado Libre.

## Has he worked in AI at a company?
His AI work is in self-directed projects since Sep 2023, built with AI coding agents. His jobs were at Torre.ai and CPS Technology.

---

# Fitness data

- He tracks recovery, sleep and strain with WHOOP and his runs with Strava.
- His fitness dashboard combines the two to show whether to train hard or recover today.
- For specific numbers (sleep hours, recovery, strain, runs), direct people to the live Fitness Dashboard at /apps/fitness-dashboard.

---

## Invoz
2025 - 2026
Helps people be understood at work: dictate into any app on the Mac or iPhone, and see how to improve how you speak.
Built Invoz, an app that turns speech into text in any app and helps people improve how they speak at work.
Designed it to help people be understood, not to change their accent, with a Rust backend and native Swift apps for Mac and iPhone.
Developed feedback on the sounds that most hurt understanding, and designed a path of words to practice next.
Created a benchmark that counts the words Invoz gets wrong for speakers of different first languages.
The problem
Being understood at work when English is not your first language. Invoz does not try to change an accent. It points at the sounds that get in the way of being understood.
How it works
Hold any key, speak, release. The text is pasted where the cursor is, in any app on the Mac or iPhone.
A native app on the Mac or iPhone records the audio and sends it to a small backend, which calls a speech-to-text model and returns the text.
Speaking feedback points at the sounds that most hurt understanding, with a designed path of words to practice next.
A benchmark counts the words Invoz gets wrong for speakers of different first languages.
Each score rests on two things: how easy the speech is to understand, and the words of the speaker's field.
Stack
Backend in Rust (Axum, Tokio), calling Groq speech-to-text
Mac app and iPhone app as a Swift package
Shared contract fixtures that both parts test against
Built with AI coding agents (Claude Code, Codex, Cursor) from my vision and specs
Where it stands
Dictation into any app is built. The practice path is designed, not built. The benchmark has only run on synthetic clips, so there are no results to report yet.
https://invoz.io

## Syncloom
2025 - 2026
One written idea becomes ready-to-review posts that you approve before anything is published.
Built Syncloom in Rust with AI coding agents, turning one written idea into English or Spanish posts for review.
Enforced approval rules so nothing posts until the exact version is approved, and saved every edit for future tuning.
Scored posts with LLM judges and rubrics before my review in the first version, and paused it after three failed runs.
The problem
Turning one idea into posts for several platforms takes time, and letting an AI post in your name without review is a risk. The post keeps the original voice, and only changes so it fits each platform better.
How it works
Write one idea. Syncloom drafts a post for each channel you pick, in English or Spanish.
Read, edit and preview every draft in a browser studio that runs on your own machine.
Approve the exact version. Nothing posts until that version is approved, and every edit is saved.
Publishing is its own explicit step after approval.
In the first version, LLM judges and rubrics scored posts before my review, and it paused after three failed runs.
Stack
Backend in Rust, a workspace with three parts that share one core: the rules, an Axum server with the browser studio, and a command line
Claude (Anthropic API) for drafting
LinkedIn sign-in, with the token kept in the Mac Keychain
Connections to Meta, LinkedIn, YouTube and Bluesky
Contract fixtures and written specs for every capability
Built with AI coding agents (Claude Code, Codex, Cursor) from my vision and specs
Where it stands
Drafting, review and approval are built.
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
Built so creators can make movies from saved scenarios and characters, and keep every video on brand.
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
A first version that captures recipes is built.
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
I use it for my own search.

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
Learning and the decision log are built. A layer that maps a person's projects to the knowledge they need is being designed.
https://elucy.camilomartinez.co
`;
