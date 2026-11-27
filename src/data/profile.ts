/**
 * The owner's skill lines, word for word from his public profile. The About page lists them and
 * its chat answers from them, so the two cannot drift apart.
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
