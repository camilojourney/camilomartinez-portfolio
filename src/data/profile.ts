import { EMAIL, OPEN_TO } from '@/lib/site';

/**
 * What the site's assistant is told about the owner. This file and `board.json` (the projects) are
 * the only two places its knowledge is written: edit a line here and the assistant answers from it
 * on the next request, with nothing to regenerate.
 *
 * Every line restates the owner's public profile. Add nothing the profile does not say, and leave
 * out anything a visitor should not be told.
 */

/**
 * The owner's skill lines, word for word from his public profile. The About page lists them and
 * the assistant answers from them, so the two cannot drift apart.
 */
export const SKILLS = [
  {
    title: 'AI',
    description: 'LLM evaluation, AI agents, prompt engineering, LangGraph, Langfuse, MCP, OpenAI API, Claude, Gemini, Hugging Face',
  },
  {
    title: 'Build',
    description: 'Python, SQL, API integration, Rust, TypeScript and JavaScript with AI coding agents (Claude Code, Codex, Cursor)',
  },
  {
    title: 'Data',
    description: 'Excel, Google Sheets, Tableau, Power BI, Looker Studio, pandas, Postgres, BigQuery, dbt, Airflow',
  },
  {
    title: 'Cloud',
    description: 'AWS (S3, Lambda, Kinesis), Google Cloud Run, Vercel, Docker, Git',
  },
] as const

export const LANGUAGES = 'English (Native), Spanish (Native)'

/** Told to the assistant after the skill lines. The second sentence keeps it from adding skills. */
export const SKILLS_NOTE =
  'The Rust, TypeScript and JavaScript in his projects were built with AI coding agents that he directs and reviews. Do not list any skill that is not on these lines.'

export const EDUCATION = [
  'MS in Business Analytics, Baruch College, Zicklin School of Business, New York, Aug 2023 - Jun 2026. GPA 3.5/4.0.',
  'Coursework: Decision Modeling & Analytics, Big Data Technologies (streaming data pipeline on AWS), Data Visualization.',
  'BS in Petroleum Engineering, Universidad Industrial de Santander, Colombia, 2014 - 2021.',
  'CUNY Startups Accelerator, go-to-market startup program, Spring 2024.',
] as const

/** His two jobs, newest first. */
export const JOBS = [
  {
    role: 'Co-Founder, CPS Technology, Jul 2021 - Apr 2023.',
    did: [
      'Ran the store and ads for a Mercado Libre computer-accessories business that reached about US$4K in monthly sales.',
      'Tested products with small ad budgets before buying stock, and tracked margin and ad spend in Looker Studio.',
      'Reported sales, margin and ad-spend data to his co-founder, who planned inventory and logistics from it.',
    ],
  },
  {
    role: 'Data Research Analyst, Torre.ai, May 2020 - Feb 2021.',
    did: [
      'Cleaned and validated professional-profile data for a recruiting marketplace and analyzed how users behaved on it.',
      'Contacted job seekers and employers on the platform, studied LinkedIn\'s recruiting model and proposed user-growth ideas.',
    ],
  },
] as const

/** His own projects. They are not a job, and the last line tells the assistant to say so. */
export const SELF_DIRECTED_WORK = {
  heading: 'AI evaluation and implementation projects (self-directed), Sep 2023 - present',
  did: [
    'Developed AI workflows and applications with evaluations, safeguards, observability and human review.',
    'Worked customer-facing with small family-run businesses, helping them adopt AI tools and organize their customer data.',
    'Wrote each project\'s documentation (vision and specs), directed AI coding agents to build it, and tested the result.',
    'These projects are his own work, not a job at a company. When asked about his experience, name the two jobs and the projects separately and give their dates.',
  ],
} as const

export const HOW_HE_WORKS = [
  'He designs AI products and tests whether they work, with the pass rule set before the results come in, and says so when they do not.',
  'He writes each project\'s vision and specs, directs AI coding agents to build it, reviews what the agents produce and tests the result.',
  'He lets a workflow run on its own once it passes its tests, and keeps a person\'s approval on the steps where a mistake would matter. In Syncloom, nothing posts until the exact version is approved.',
  'He scores AI output with rubrics and LLM judges before human review, and reports what fails.',
] as const

export const FITNESS = [
  'He tracks recovery, sleep and strain with WHOOP and his runs with Strava.',
  'His fitness dashboard combines the two to show whether to train hard or recover today.',
  'For specific numbers (sleep hours, recovery, strain, runs), direct people to the live Fitness Dashboard at /apps/fitness-dashboard.',
] as const

/** The questions recruiters ask most, with the answers the assistant should give. */
export const RECRUITER_FAQ = [
  {
    question: 'Is Camilo available for work?',
    answer: 'Yes. He is available immediately for full-time roles.',
  },
  {
    question: 'What kind of roles is he looking for?',
    answer: 'AI evaluation, implementation and deployment roles, such as AI Evaluation Analyst, AI Deployment Associate, AI Implementation Associate and AI Product or Solutions Analyst.',
  },
  {
    question: 'Where is he located?',
    answer: 'New York City. Open to on-site or hybrid roles in New York City, or remote roles in the US.',
  },
  {
    question: 'What is he strongest at?',
    answer: 'Designing tests for AI workflows, measuring their quality, and putting human review in the loop. He also maps a workflow into steps, connects the APIs and analyzes operating data in SQL and Python.',
  },
  {
    question: 'How does he handle AI review?',
    answer: 'In Syncloom, the exact version of a post must be approved before it can post. The first version used LLM judges and rubrics to score posts before his review.',
  },
  {
    question: 'What is his educational background?',
    answer: 'MS in Business Analytics from Baruch College, and a BS in Petroleum Engineering from Universidad Industrial de Santander.',
  },
  {
    question: 'What did he do before AI?',
    answer: 'He studied petroleum engineering in Colombia, worked as a Data Research Analyst at Torre.ai, then co-founded CPS Technology, a computer-accessories store on Mercado Libre.',
  },
  {
    question: 'Has he worked in AI at a company?',
    answer: 'His AI work is in self-directed projects since Sep 2023, built with AI coding agents. His jobs were at Torre.ai and CPS Technology.',
  },
] as const

/**
 * What he is open to and how to reach him. The assistant treats these as the final word when
 * another line disagrees.
 */
export const RECRUITER_FACTS = {
  // The board's caption reads "Open to <roles>"; the chat sentence supplies its own "open to".
  targetRoles: OPEN_TO.replace(/^Open to /, ''),
  location: 'NYC',
  workModes: 'remote/hybrid teams',
  email: EMAIL,
} as const

/** What a visitor reads when the assistant cannot answer: the facts a recruiter came for, and a way to reach him. */
export const CHAT_UNAVAILABLE_RECRUITER_FALLBACK =
  `AI service is temporarily unavailable, but here is the direct answer: Camilo is open to ${RECRUITER_FACTS.targetRoles} in ${RECRUITER_FACTS.location}, including ${RECRUITER_FACTS.workModes}. Reach him at [${RECRUITER_FACTS.email}](mailto:${RECRUITER_FACTS.email}).`
