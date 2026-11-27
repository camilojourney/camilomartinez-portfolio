import currentProjects from './current-projects.json';
import otherPages from './other-project-pages.json';
import supportingProjects from './supporting-projects.json';

export type ProjectStatus = 'live' | 'prototype' | 'in-progress' | 'concept';
export type ProjectTier = 1 | 2 | 3;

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
  tier: ProjectTier;
  caseStudyHref: string;
  description: string;
  status?: ProjectStatus;
}

function study(record: Study, tier: ProjectTier): ProjectMeta {
  const description = record.bullets?.[0];
  if (!description) throw new Error(`Missing project summary: ${record.slug}`);
  return { ...record, tier, description, caseStudyHref: `/projects/${record.slug}` };
}

export const projects: ProjectMeta[] = [
  ...currentProjects.map(record => study(record, 1)),
  ...supportingProjects.map(record => study(record, ['ai-advisor-board', 'genpeli'].includes(record.slug) ? 2 : 3)),
  {
    slug: 'holusight',
    title: 'Holusight',
    description:
      'Hybrid retrieval system combining BM25 lexical search, vector embeddings, and reciprocal rank fusion (RRF) reranking. Answer synthesis is grounded with source citations.',
    tags: ['RAG', 'Search', 'AI Engineering'],
    status: 'prototype',
    tier: 2,
    caseStudyHref: '/projects/holusight',
    previewImage: '/images/previews_main/holusight.png',
  },
];

// Existing case-study URLs that are not cards in the work index.
export const projectStories = [...projects, ...otherPages.map(record => study(record, 3))];
