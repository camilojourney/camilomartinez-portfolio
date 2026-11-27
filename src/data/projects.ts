import board from './board.json';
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
  ...board.projects.map(p => study({
    slug: p.slug, title: p.title, dates: p.dates, tags: [], bullets: p.bullets,
    caption: p.alt, previewImage: p.image, github: p.repo ?? undefined,
  }, 1)),
];

// Preserve previously verified case-study links without adding them to the six-project shelf.
export const projectStories = [...projects, ...supportingProjects.map(p => study(p, 3)), ...otherPages.map(p => study(p, 3))];
