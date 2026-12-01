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
    caseStudyHref: `/projects/${record.slug}`,
  };
}

const boardStories = board.projects.map(p => study({
  slug: p.slug, title: p.title, dates: p.dates, tags: [], bullets: p.bullets,
  caption: p.alt, previewImage: p.image, github: p.repo ?? undefined,
}));

/** Every project page: the six board projects and the earlier verified stories. */
export const projectStories: ProjectMeta[] = [...boardStories, ...supportingProjects.map(study), ...otherPages.map(study)];

function story(slug: string): ProjectMeta {
  const found = projectStories.find(p => p.slug === slug);
  if (!found) throw new Error(`Unknown project: ${slug}`);
  return found;
}

/**
 * The Work page's two shelves, in the order shown. The sitemap lists the same pages.
 * A story on neither shelf still opens by its address.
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
].map(story);
