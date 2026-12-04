import board from './board.json';
import otherPages from './other-project-pages.json';
import supportingProjects from './supporting-projects.json';

/** One titled part of a project page: a paragraph, or a list when `list` is set. */
export interface StorySection {
  heading: string;
  items: string[];
  list: boolean;
}

interface Study {
  slug: string;
  title: string;
  tags: string[];
  dates?: string;
  /** What the project does, in one sentence: the line on its shelf card, and under its title unless `headline` is set. */
  promise: string;
  /** The line under the title on the project's own page, when it differs from the shelf line. */
  headline?: string;
  /** The introduction, then what was built, one line each. */
  bullets: string[];
  /** The problem, how it works and the stack. A part with no facts behind it is left out. */
  sections?: StorySection[];
  /** A last part, read after all the others: how to read the result, or what it shows. */
  closing?: StorySection;
  /** Where to see the project: its address, or words that say what the link opens. */
  link?: { label: string; href: string };
  /** What the picture shows, when it differs from the caption under it. */
  alt?: string;
  caption?: string;
  github?: string;
  /** For an entry with no write-up of its own: the page its card opens instead. */
  opens?: string;
  previewImage: string;
  /** Width and height of the picture file, in pixels. */
  previewSize?: [number, number];
  /** Keep a subject near the top edge visible when a shelf crops the picture. */
  previewPosition?: 'top';
  /** A drawn picture that fills its frame. Otherwise the picture is a screenshot, shown whole. */
  artwork?: boolean;
}

/** Every drawn picture is made at this size. */
const ARTWORK_SIZE: [number, number] = [1500, 844];

export interface ProjectMeta extends Study {
  caseStudyHref: string;
  sections: StorySection[];
  artwork: boolean;
  previewSize: [number, number];
  /** What the preview picture shows, for readers who cannot see it. */
  previewAlt: string;
}

function study(record: Study): ProjectMeta {
  if (!record.promise || record.bullets.length === 0) throw new Error(`Missing project summary: ${record.slug}`);
  return {
    ...record,
    sections: record.sections ?? [],
    artwork: record.artwork ?? false,
    previewSize: record.previewSize ?? ARTWORK_SIZE,
    previewAlt: record.alt || record.caption || `${record.title} preview`,
    caseStudyHref: record.opens ?? `/projects/${record.slug}`,
  };
}

/** The board writes a link as its bare address. An address on this site opens as a page of it. */
const addressed = (address: string) => ({
  label: address,
  href: address.startsWith('camilomartinez.co/') ? address.slice('camilomartinez.co'.length) : `https://${address}`,
});

const boardStories = board.projects.map(p => study({
  slug: p.slug, title: p.title, dates: p.dates, tags: [], promise: p.promise, bullets: p.bullets, sections: p.sections,
  link: p.link ? addressed(p.link) : undefined, alt: p.alt, caption: p.caption ?? undefined,
  previewImage: p.image, github: p.repo ?? undefined, artwork: true,
}));

const entries: ProjectMeta[] = [...boardStories, ...(supportingProjects as Study[]).map(study), ...(otherPages as Study[]).map(study)];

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
export const selectedProjects: ProjectMeta[] = boardStories;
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
  'data-analytics-portfolio',
].map(story);
