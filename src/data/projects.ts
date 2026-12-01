import board from './board.json';
import otherPages from './other-project-pages.json';
import supportingProjects from './supporting-projects.json';

export type ProjectStatus = 'live' | 'prototype' | 'in-progress' | 'concept';

interface Study {
  slug: string;
  title: string;
  tags: string[];
  dates?: string;
  bullets?: string[];
  caption?: string;
  github?: string;
  appHref?: string;
  appLabel?: string;
  /** For an entry with no write-up of its own: the page its card opens instead. */
  opens?: string;
  previewImage: string;
}

export interface ProjectMeta extends Study {
  caseStudyHref: string;
  description: string;
  /** What the preview picture shows, for readers who cannot see it. */
  previewAlt: string;
  status?: ProjectStatus;
}

function study(record: Study): ProjectMeta {
  const description = record.bullets?.[0];
  if (!description) throw new Error(`Missing project summary: ${record.slug}`);
  return {
    ...record,
    description,
    previewAlt: record.caption || `${record.title} preview`,
    caseStudyHref: record.opens ?? `/projects/${record.slug}`,
  };
}

const boardStories = board.projects.map(p => study({
  slug: p.slug, title: p.title, dates: p.dates, tags: [], bullets: p.bullets,
  caption: p.alt, previewImage: p.image, github: p.repo ?? undefined,
}));

const entries: ProjectMeta[] = [...boardStories, ...(supportingProjects as Study[]).map(study), ...otherPages.map(study)];

/** Every project page: the six board projects and the earlier verified stories. */
export const projectStories: ProjectMeta[] = entries.filter(p => !p.opens);

function story(slug: string): ProjectMeta {
  const found = entries.find(p => p.slug === slug);
  if (!found) throw new Error(`Unknown project: ${slug}`);
  return found;
}

/**
 * The Work page's two shelves, in the order shown. The sitemap lists the same pages.
 * Accountability Partner has no write-up: its card opens the habits board itself.
 */
export const selectedProjects: ProjectMeta[] = [...boardStories, story('data-analytics-portfolio')];
export const otherProjects: ProjectMeta[] = [
  'uber-nyc-dashboard',
  'nlp-data-science',
  'interactive-chatbot',
  'genpeli',
  'ai-advisor-board',
  'focus-time',
  'astoria-conquest',
  'hrv-research',
  'accountability-partner',
].map(story);
