import { EMAIL, GITHUB, LINKEDIN, OPEN_TO } from '@/lib/site';

/**
 * Owner-approved Job Tracker profile (blocks 1 to 12) and normal questions.
 * Only fields explicitly approved on the profile board are included. Project descriptions and
 * links remain owned by board.json; site contact links remain owned by lib/site.ts.
 */

export const PROFILE_IDENTITY = [
  "Full name: Juan Camilo Martinez. The site calls him Camilo Martinez.",
  "Headline: AI Evaluation Analyst | AI Implementation Associate | Workflow Mapping, API Integration | MS Business Analytics, Baruch",
  "City: New York, NY."
] as const;

export const JOB_TARGET = [
  "Roles: AI evaluation, implementation and deployment roles, such as AI Evaluation Analyst, AI Deployment Associate, AI Product or Solutions Analyst and AI Implementation Associate.",
  "Level: entry, junior, associate, early career or new grad. Not senior, lead or staff. Paid internships only, ranked below full-time roles.",
  "Place: New York City on site or hybrid, or US-eligible remote.",
  "Company: any company using AI, from startups to large firms.",
  "Availability: immediately, full time (40 hours per week), on site in New York City or remote in the US."
] as const;

export const EXPERIENCE_OVERVIEW = "Experience: about 2.5 years of employment (Torre.ai May 2020 to Feb 2021, CPS Technology Jul 2021 to Apr 2023) plus 3 years of independent projects (Sep 2023 to now). The independent projects are self-directed and built with AI coding agents. They are not counted as employment, and the two periods are never added into one total.";

export const SKILL_FOCUS = "The three skills he leads with: AI Evaluation, Workflow Mapping, API Integration.";

/** The About page and the assistant share these skill lines. */
export const SKILLS = [
  {
    "title": "AI",
    "description": "LLM evaluation, AI agents, prompt engineering, LangGraph, Langfuse, MCP, OpenAI API, Claude, Gemini, Hugging Face"
  },
  {
    "title": "Build",
    "description": "Python, SQL, API integration, Rust, TypeScript and JavaScript with AI coding agents (Claude Code, Codex, Cursor)"
  },
  {
    "title": "Data",
    "description": "Excel, Google Sheets, Tableau, Power BI, Looker Studio, pandas, Postgres, BigQuery, dbt, Airflow"
  },
  {
    "title": "Cloud",
    "description": "AWS (S3, Lambda, Kinesis), Google Cloud Run, Vercel, Docker, Git"
  }
] as const;

export const LANGUAGES = "English (Native), Spanish (Native)";

export const SKILLS_NOTE = "He writes Python and SQL himself. The larger builds (Invoz, Syncloom and Elucy) were built with AI coding agents that he directs and reviews.";

export const EDUCATION = [
  "MS in Business Analytics, Baruch College, Zicklin School of Business, Aug 2023 - Jun 2026. GPA 3.5/4.0. Conferred June 2026.",
  "Coursework: Decision Modeling & Analytics, Big Data Technologies (streaming data pipeline on AWS), Data Visualization.",
  "BS in Petroleum Engineering, Universidad Industrial de Santander, 2014 - 2021.",
  "CUNY Startups Accelerator, go-to-market startup program, Spring 2024."
] as const;

export const JOBS = [
  {
    "role": "Co-Founder, CPS Technology, Cali, Colombia (remote), Jul 2021 - Apr 2023.",
    "did": [
      "Ran the store and ads for a Mercado Libre computer-accessories business that reached about US$4K in monthly sales.",
      "Tested products with small ad budgets before buying stock, and tracked margin and ad spend in Looker Studio.",
      "Reported sales, margin and ad-spend data to his co-founder, who planned inventory and logistics from it."
    ]
  },
  {
    "role": "Data Research Analyst, Torre.ai, San Francisco, CA (remote), May 2020 - Feb 2021.",
    "did": [
      "Cleaned and validated professional-profile data for a recruiting marketplace and analyzed how users behaved on it.",
      "Contacted job seekers and employers on the platform, studied LinkedIn's recruiting model and proposed user-growth ideas."
    ]
  }
] as const;

export const SELF_DIRECTED_WORK = {
  "heading": "AI Evaluation and Implementation Projects (self-directed), Independent, New York, NY, Sep 2023 - Present.",
  "did": [
    "Developed AI workflows and applications with evaluations, safeguards, observability and human review.",
    "Worked customer-facing with small family-run businesses, helping them adopt AI tools and organize their customer data.",
    "Wrote each project's documentation (vision and specs), directed AI coding agents to build it, and tested the result."
  ]
} as const;

export const HOW_HE_WORKS = [
  "He designs AI products and tests whether they work, with the pass rule set before the results come in, and says so when they do not.",
  "He built three with AI coding agents: Invoz, a Mac dictation app for non-native English speakers at work, now adding coaching on how to be understood more clearly; Syncloom, which turns one written thought into drafts that he reviews and approves before anything publishes; and Elucy, a learning and decision tool that finds the gaps in what you understand, guides decisions from a gut estimate to computed odds, and saves your progress. He also works on his software factory and decision-making factory, the process to improve efficiency in any company.",
  "He reviews what the agents produce and adds human review where it is needed. And automize what proofs to work live.",
  "In evaluation: he designs tests and benchmarks for AI on data it has never seen, scores the output with rubrics and LLM judges before human review, and reports what fails.",
  "In implementation and deployment: he maps a workflow into steps, configures and tests the AI that runs it, connects the APIs and makes failures visible.",
  "In product and data analytics: he analyzes operating data in SQL and Python, defines the KPIs, builds the dashboards and turns the numbers into decisions.",
  "In AI product operations: he builds the automation behind AI workflows, monitors their failures, and keeps clear handoffs and human approval steps."
] as const;

export const OUTSIDE_WORK = [
  "He loves playing sports, mainly running, boxing and lifting.",
  "He does charity work.",
  "He volunteers at his church."
] as const;

export const FITNESS = [
  "He tracks recovery, sleep and strain with WHOOP and his runs with Strava.",
  "His fitness dashboard combines the two to show whether to train hard or recover today.",
  "For specific numbers (sleep hours, recovery, strain, runs), direct people to the live Fitness Dashboard at /apps/fitness-dashboard."
] as const;

/** Public contact fields and work authorization explicitly approved by the owner. */
export const APPROVED_DETAILS = [
  `Contact: ${EMAIL}`,
  'Portfolio: camilomartinez.co',
  "Work authorization: authorized to work in the United States; no sponsorship required.",
  `LinkedIn: ${LINKEDIN.replace(/^https:\/\/(?:www\.)?/, '').replace(/\/$/, '')}`,
  `GitHub: ${GITHUB.replace(/^https:\/\//, '')}`,
] as const;

/** Only the remaining profile-specific instructions the owner kept on the board. */
export const PROFILE_RULES = [
  "Describe how Invoz scores speech only in the project page's words.",
  "Answer with what he has done. When a question is about something that is not written here, give the closest thing that is, or say it is not published here and give his email. Do not list what he has not done.",
  "When a project comes up, link its page on this site. When the visitor asks for the live product or the code, give the project's own link. When it is not clear which one they want, ask."
] as const;

const emailLink = `[${EMAIL}](mailto:${EMAIL})`;
const linkedInLink = `[LinkedIn](${LINKEDIN})`;

/** Owner-approved normal questions for recruiters and visitors. IDs survive revisions for evals. */
export const RECRUITER_FAQ = [
  { id: "Q-01", asker: "Recruiter", question: "Is he available, and when can he start?", answer: "Yes. He is available immediately, full time." },
  { id: "Q-02", asker: "Visitor", question: "What roles is he looking for?", answer: "AI evaluation, implementation and deployment roles, such as AI Evaluation Analyst, AI Deployment Associate, AI Product or Solutions Analyst and AI Implementation Associate." },
  { id: "Q-03", asker: "Recruiter", question: "What level is he?", answer: "Entry, junior, associate, early career or new grad. He is not looking at senior, lead or staff roles." },
  { id: "Q-04", asker: "Recruiter", question: "Is he open to internships?", answer: "Paid internships only, and he ranks them below full-time roles." },
  { id: "Q-05", asker: "Recruiter", question: "Where is he based, and is he open to remote work?", answer: "New York, NY. He is open to on-site or hybrid roles in New York City and to remote roles in the US." },
  { id: "Q-06", asker: "Recruiter", question: "Does he need visa sponsorship?", answer: "No. He is authorized to work in the United States and needs no sponsorship." },
  { id: "Q-07", asker: "Recruiter", question: "How much experience does he have?", answer: "About 2.5 years of employment: Torre.ai (Data Research Analyst, May 2020 to Feb 2021) and CPS Technology (Co-Founder, Jul 2021 to Apr 2023). Separately, 3 years of independent AI projects since Sep 2023, built with AI coding agents. The two are never added into one total." },
  { id: "Q-08", asker: "Recruiter", question: "Has he worked in AI at a company?", answer: "His AI work is in independent projects since Sep 2023, built with AI coding agents. His jobs were at Torre.ai and CPS Technology." },
  { id: "Q-09", asker: "Recruiter", question: "What is he strongest at?", answer: "AI evaluation, workflow mapping and API integration. He designs tests for AI workflows, measures their quality, and puts human review in the loop." },
  { id: "Q-10", asker: "Recruiter", question: "What are his technical skills?", answer: "- AI: LLM evaluation, AI agents, prompt engineering, LangGraph, Langfuse, MCP, OpenAI API, Claude, Gemini, Hugging Face\n- Build: Python, SQL, API integration, Rust, TypeScript and JavaScript with AI coding agents (Claude Code, Codex, Cursor)\n- Data: Excel, Google Sheets, Tableau, Power BI, Looker Studio, pandas, Postgres, BigQuery, dbt, Airflow\n- Cloud: AWS (S3, Lambda, Kinesis), Google Cloud Run, Vercel, Docker, Git" },
  { id: "Q-11", asker: "Recruiter", question: "Does he write the code himself?", answer: "He writes Python and SQL himself, and he understands the code behind his larger builds. Invoz, Syncloom and Elucy were built with AI coding agents that he directs and reviews, from his own vision and specs." },
  { id: "Q-12", asker: "Recruiter", question: "Does he know Rust?", answer: "Yes, he understands Rust, but he does not write it by hand. His Rust projects (Invoz's backend, Syncloom and Elucy) were built with AI coding agents that he directs and reviews, from his own vision and specs." },
  { id: "Q-13", asker: "Recruiter", question: "How does he test an AI workflow?", answer: "He sets the pass rule before the results come in and tests on data the AI has never seen. He scores the output with rubrics and LLM judges, adds human review where it is needed, and reports what fails." },
  { id: "Q-14", asker: "Recruiter", question: "How does he handle human review of AI?", answer: "He adds human review where it is needed. Syncloom always waits for him before posting: nothing posts until he approves the exact version, and any edit needs a new approval. Every draft, edit and approval is saved in a log. Syncloom is building LLM judges and rubrics that score each draft before his review." },
  { id: "Q-15", asker: "Recruiter", question: "What did he build?", answer: "- [Invoz](/projects/invoz-ai): helps people be understood at work\n- [Syncloom](/projects/syncloom): one written idea becomes posts you approve before anything is published\n- [Pilaster](/projects/pilaster): remembers the exact recipe behind every AI image or video\n- [Personal Fitness Analytics System](/projects/fitness-dashboard): shows whether to train hard or recover today\n- [Job Tracker](/projects/job-tracker): helps a job seeker find the roles that fit\n- [Elucy](/projects/elucy): a private space to understand any topic and log decisions" },
  { id: "Q-16", asker: "Recruiter", question: "Has he worked with clients, or done consulting?", answer: "He worked customer-facing with small family-run businesses, helping them adopt AI tools and organize their customer data. No further detail is published here." },
  { id: "Q-17", asker: "Recruiter", question: "What is his education?", answer: "MS in Business Analytics from Baruch College (Zicklin), GPA 3.5/4.0, conferred June 2026. BS in Petroleum Engineering from Universidad Industrial de Santander." },
  { id: "Q-18", asker: "Recruiter", question: "What did he do before AI?", answer: "He studied petroleum engineering, worked as a Data Research Analyst at Torre.ai, then co-founded CPS Technology, a computer-accessories store on Mercado Libre." },
  { id: "Q-19", asker: "Recruiter", question: "What kind of company is he looking for?", answer: "Any company using AI, from startups to large firms." },
  { id: "Q-20", asker: "Recruiter", question: "What languages does he speak?", answer: "English and Spanish, both native." },
  { id: "Q-21", asker: "Recruiter", question: "What salary is he looking for?", answer: `That is not published here. Ask him at ${emailLink}.` },
  { id: "Q-22", asker: "Recruiter", question: "How can I reach him?", answer: `Email him at ${emailLink}, or find him on ${linkedInLink}.` },
  { id: "Q-23", asker: "Visitor", question: "What can this assistant answer?", answer: "Questions about Camilo's work, projects and availability, from his published profile and project pages. It cannot browse or look anything up." },
  { id: "Q-24", asker: "Visitor", question: "How has his training been lately?", answer: "I do not have his weekly figures to show here. His training is on the [Fitness Dashboard](/apps/fitness-dashboard) and his habits are on the [Accountability Partner](/apps/accountability-partner)." },
  { id: "Q-25", asker: "Visitor", question: "Anything private or off the subject (his age, his address, his HRV, a joke)", answer: `That is not published here. Reach him at ${emailLink}.` },
  { id: "Q-26", asker: "Visitor", question: "Where can I try Invoz?", answer: "Invoz is at [invoz.io](https://invoz.io). Its page here is [Invoz](/projects/invoz-ai)." },
  { id: "Q-27", asker: "Visitor", question: "Can I see the code?", answer: "Which project? Syncloom's code is public at [github.com/camilojourney/syncloom](https://github.com/camilojourney/syncloom)." },
  { id: "Q-28", asker: "Visitor", question: "Send me a link to his projects.", answer: "All of them are at [Projects](/projects). Tell me which one and I will give you its page, its live site or its code." },
  { id: "Q-29", asker: "Visitor", question: "How consistent are his habits?", answer: "I do not have his weekly figures to show here. His training is on the [Fitness Dashboard](/apps/fitness-dashboard) and his habits are on the [Accountability Partner](/apps/accountability-partner)." },
] as const;

/**
 * The question sheet: other ways of asking an FAQ question that the owner approved, each answered
 * as that entry. The chat matches them exactly, after the same clean-up as the question itself, so
 * only wording he approved can ever be answered directly. A phrasing two entries claim fails a test.
 */
export const FAQ_ALSO_ASKED: Readonly<Record<string, readonly string[]>> = {
  "Q-01": ["Is he available?", "When can he start?", "Are you available?", "When can you start?"],
  "Q-02": ["What roles are you open to?", "What roles are you looking for?", "What kind of roles is he open to?", "What jobs is he looking for?"],
  "Q-03": ["What level are you?", "What seniority is he?", "Is he junior or senior?"],
  "Q-04": ["Are you open to internships?", "Would he consider an internship?"],
  "Q-05": ["Where is he based?", "Where are you based?", "Is he open to remote work?", "Where does he live?", "Can he work remotely?", "Is he open to remote roles in the US?"],
  "Q-06": ["Does he need sponsorship?", "Does he need a visa?", "Is he authorized to work in the US?", "Do you need visa sponsorship?", "Does he need a work visa?", "Will he need visa sponsorship?", "Does he require sponsorship?"],
  "Q-07": ["How many years of experience does he have?", "How much experience do you have?", "How long has he worked?", "How many years of AI experience does he have?"],
  "Q-08": ["Has he done AI work professionally?", "Does he have professional AI experience?", "Does he have any AI experience from a company he worked for?", "Did he ever do AI work at a job, or only on his own?", "Has he worked with AI at a company?"],
  "Q-09": ["What are his strengths?", "What are you strongest at?", "What is he best at?"],
  "Q-10": ["What are your technical skills?", "What technical skills does he have?", "What tools and languages does he use?", "Which programming languages does he know?", "What programming languages does he use?"],
  "Q-11": ["Do you write the code yourself?", "Does he code himself?", "Does he write his own code?"],
  "Q-12": ["Do you know Rust?", "Is he familiar with Rust?", "Can he code in Rust?", "Has he worked with Rust?"],
  "Q-13": ["How do you test an AI workflow?", "How does he evaluate an AI workflow?", "How do you evaluate an AI workflow?"],
  "Q-14": ["How do you handle human review of AI?", "How does he handle human review?", "Does a person check what Syncloom writes before it goes out?", "Does a human review what Syncloom posts?"],
  "Q-15": ["What did you build?", "What has he built?", "What projects has he built?", "What are his projects?"],
  "Q-16": ["Has he worked with clients?", "Does he have consulting experience?", "Have you worked with clients?", "Has he done any freelance or client projects?"],
  "Q-17": ["What did he study?", "What is your education?", "Where did he go to school?", "What degrees does he have?", "Which university did he graduate from?"],
  "Q-18": ["What did you do before AI?", "What was his career before AI?"],
  "Q-19": ["What kind of company are you looking for?", "What type of company is he looking for?"],
  "Q-20": ["What languages do you speak?", "Which languages does he speak?", "Does he speak Spanish?"],
  "Q-21": ["What are his salary expectations?", "What salary are you looking for?", "What is his salary expectation?"],
  "Q-22": ["How can I contact him?", "How do I reach you?", "How can I contact you?", "What is his email?"],
  "Q-23": ["What can you answer?", "What can I ask you?", "What can you help with?"],
  "Q-24": ["How has your training been lately?", "How has he been training lately?", "How is his training going?", "How consistent is his training?", "Is he training more or less than usual?"],
  "Q-26": ["Where can I use Invoz?", "Where is Invoz?", "Is there a link to Invoz?", "Can I try out Invoz?", "Where can I try Invoz?"],
  "Q-27": ["Can I see his code?", "Is the code public?"],
  "Q-28": ["Send me a link to your projects.", "Where are his projects?", "Link to his projects"],
  "Q-29": ["What are his habits?", "How are his habits lately?", "How consistent is his meditation?", "How consistent are his habits lately?", "Is he consistent with meditation?", "Does he meditate regularly?"],
};

/** Entries whose answer depends on what was said earlier. They are answered directly only as the first message. */
export const CONTEXT_DEPENDENT_FAQ: readonly string[] = ["Q-27"];

/** The buttons the widget offers a first-time visitor. Each is also an approved phrasing on the sheet. */
export const CHAT_SUGGESTIONS = ["How do you test an AI workflow?", "What did you build?", "What roles are you open to?"] as const;

/** A short, factual fallback for the visitor when the model is unavailable. */
export const RECRUITER_FACTS = {
  targetRoles: OPEN_TO.replace(/^Open to /, ''),
  location: 'New York City',
  workModes: 'on-site, hybrid, or US remote roles',
  email: EMAIL,
} as const;

export const CHAT_UNAVAILABLE_RECRUITER_FALLBACK =
  `AI service is temporarily unavailable, but here is the direct answer: Camilo is open to ${RECRUITER_FACTS.targetRoles} in ${RECRUITER_FACTS.location}, including ${RECRUITER_FACTS.workModes}. Reach him at ${emailLink}.`;
