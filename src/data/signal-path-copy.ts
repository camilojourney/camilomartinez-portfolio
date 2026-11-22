import type { StageId } from '@/data/signal-path'

/**
 * DRAFT COPY for the home hero (Signal path). None of this is final.
 *
 * It was written to make the layout real before the owner has answered the consulting questions
 * (offer name, who it is for, what a client gets, how to reach you, roles versus consulting first).
 * Every line below is tagged `status: 'draft'`, and while SHOW_DRAFT_TAGS is true the page shows a
 * dashed "draft" tag next to each one, so no draft can be mistaken for final.
 *
 * To finish a line: replace its text, change its status to 'final'. When none is left, set
 * SHOW_DRAFT_TAGS to false (or delete DraftTag and this machinery).
 */

export type CopyStatus = 'draft' | 'final'

export interface CopyLine {
  text: string
  status: CopyStatus
}

/** Turn this off only when every line below is final. */
export const SHOW_DRAFT_TAGS = true

export const isDraftTagged = (line: CopyLine) => SHOW_DRAFT_TAGS && line.status === 'draft'

const draft = (text: string): CopyLine => ({ text, status: 'draft' })

export const SIGNAL_COPY = {
  // DRAFT: owner question 3 (offer name) and 4 (who it is for).
  headline: draft('Where is your AI stuck?'),
  pitch: draft(
    'I help teams implement AI. Pick the stage where yours stalls and see how I got past it in my own products.',
  ),
  // DRAFT: the main button before a stage is picked. Owner question 6 (how a client reaches you).
  idleButton: draft('Tell me where you are stuck'),
  // DRAFT: the main button after a pick reads "<prefix> <stage>", for example "Email me about pipelines".
  pickedButtonPrefix: draft('Email me about'),
  // DRAFT: owner question 2 (roles or consulting first).
  caption: draft('Open to Applied AI Engineer roles, and AI implementation projects'),
  // DRAFT: line under the path before a stage is picked.
  pathHint: draft('Pick a stage to keep only the projects with proof there.'),
  // DRAFT: mail subjects. The stage is appended in lower case to the second one.
  subjectIdle: draft('AI implementation project'),
  subjectStagePrefix: draft('AI implementation project: stuck at'),
} as const satisfies Record<string, CopyLine>

/**
 * DRAFT: one line of proof under each stage, in words the site already uses on its project pages.
 * Owner question 7 (is the grouping right) decides whether these stay true.
 */
export const STAGE_FACTS: Record<StageId, CopyLine> = {
  research: draft('46 papers read for one pipeline'),
  models: draft('Whisper, wav2vec2, embeddings, gradient boosting'),
  pipelines: draft('FastAPI services, a publishing API, daily ingestion'),
  agents: draft('Orchestration on a Redis event bus, with guardrails'),
  evaluation: draft('LLM-as-judge, observability, failure patterns'),
  users: draft('Live apps you can open today'),
}

export const stageSubject = (stageLabel: string) =>
  `${SIGNAL_COPY.subjectStagePrefix.text} ${stageLabel.toLowerCase()}`
