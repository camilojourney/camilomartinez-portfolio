import board from '@/data/board.json';
import {
  APPROVED_DETAILS, EDUCATION, EXPERIENCE_OVERVIEW, FITNESS, HOW_HE_WORKS, JOBS, JOB_TARGET,
  LANGUAGES, PROFILE_IDENTITY, RECRUITER_FAQ, SELF_DIRECTED_WORK, SKILL_FOCUS, SKILLS, SKILLS_NOTE,
} from '@/data/profile';

/**
 * Everything the assistant is told about the owner and his projects. It is put together, when the
 * server loads, from the two files he edits: `profile.ts` for himself and `board.json` for the
 * projects. Nothing here is written by hand and there is no generated copy to keep in step.
 */

const bullets = (lines: readonly string[]) => lines.map(line => `- ${line}`).join('\n');

// The review board owns how the owner names and describes himself, as it does for every page.
const identity = [
  `# ${board.copy.name}`, board.copy.lede, `${board.copy.caption}, ${board.copy.captionTail}.`,
  bullets(PROFILE_IDENTITY),
  '# What he is looking for',
  bullets(JOB_TARGET),
  '# Approved contact and eligibility',
  bullets(APPROVED_DETAILS),
].join('\n');

const background = [
  '# Background',
  EXPERIENCE_OVERVIEW,
  '## Education',
  bullets(EDUCATION),
  '## Jobs',
  ...JOBS.map(job => `- ${job.role}\n${job.did.map(line => `  - ${line}`).join('\n')}`),
  `## ${SELF_DIRECTED_WORK.heading}`,
  bullets(SELF_DIRECTED_WORK.did),
].join('\n');

const skills = [
  '# Skills',
  SKILL_FOCUS,
  bullets([...SKILLS.map(skill => `${skill.title}: ${skill.description}`), `Languages: ${LANGUAGES}`]),
  SKILLS_NOTE,
].join('\n');

const faq = ['# FAQ', ...RECRUITER_FAQ.map(entry => `## ${entry.question}\n${entry.answer}`)].join('\n');

/** One project as the assistant reads it: every line of its page, and only the links that page gives. */
function projectNote(project: (typeof board.projects)[number]): string {
  const links = [`/projects/${project.slug}`, project.link ? `https://${project.link}` : null, project.repo];
  return [
    `## ${project.title}`,
    project.dates,
    project.promise,
    bullets(project.bullets),
    ...project.sections.flatMap(section => [section.heading, bullets(section.items)]),
    `Links: ${[...new Set(links.filter((link): link is string => Boolean(link)))].join(', ')}`,
  ].join('\n');
}

export const KNOWLEDGE_BASE = [
  identity,
  background,
  skills,
  ['# How he works', bullets(HOW_HE_WORKS)].join('\n'),
  ['# Fitness data', bullets(FITNESS)].join('\n'),
  faq,
  ['# Projects', ...board.projects.map(projectNote)].join('\n\n'),
].join('\n\n---\n\n');
