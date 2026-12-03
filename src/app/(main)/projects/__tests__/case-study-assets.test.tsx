import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { ComponentPropsWithoutRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { Shelf } from '@/components/projects/BoardProject';

/* eslint-disable @next/next/no-img-element */
vi.mock('next/image', () => ({
  default: ({ fill: _fill, priority: _priority, src, alt, ...rest }: Omit<ComponentPropsWithoutRef<'img'>, 'src'> & {
    fill?: boolean;
    priority?: boolean;
    src: string | { src: string };
  }) => (
    <img
      alt={alt}
      src={typeof src === 'string' ? src : src.src}
      {...rest}
    />
  ),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: Omit<ComponentPropsWithoutRef<'a'>, 'href'> & { href: string | URL }) => (
    <a href={href instanceof URL ? href.toString() : href} {...rest}>
      {children}
    </a>
  ),
}));

import ProjectDetailPage, { generateMetadata, generateStaticParams } from '../[slug]/page';

function getHeroImageSrc(html: string) {
  const match = html.match(/<figure\b[^>]*>[\s\S]*?<img\b[^>]*\bsrc="([^"]+)"/);

  return match?.[1];
}

describe('project case study assets', () => {
  it('renders public hero images for case-study pages', async () => {
    const params = await generateStaticParams();
    const slugs = params.map(({ slug }) => slug);

    for (const slug of slugs) {
      const page = await ProjectDetailPage({ params: Promise.resolve({ slug }) });
      const html = renderToStaticMarkup(page);
      const heroImageSrc = getHeroImageSrc(html);

      expect(heroImageSrc, `missing hero image for ${slug}`).toBeDefined();
      expect(heroImageSrc?.startsWith('/images/') ).toBe(true);
      expect(existsSync(join(process.cwd(), 'public', heroImageSrc ?? ''))).toBe(true);
    }
  });

  it('names each project page after its project, with the line under the title as its description', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ slug: 'genpeli' }) })).toMatchObject({
      title: 'Genpeli',
      description: 'A long video goes in. Short captioned clips come out for the creator to review.',
    });
    expect(await generateMetadata({ params: Promise.resolve({ slug: 'syncloom' }) })).toMatchObject({
      title: 'Syncloom',
      description: 'One written idea becomes ready-to-review posts that you approve before anything is published.',
    });
  });

  it('takes an analytics collection reader to an existing dashboard case study', async () => {
    const page = await ProjectDetailPage({ params: Promise.resolve({ slug: 'data-analytics-portfolio' }) });
    const html = renderToStaticMarkup(page);
    expect(html).toContain('href="/projects/uber-nyc-dashboard"');
    expect((await generateStaticParams()).map(({ slug }) => slug)).toContain('uber-nyc-dashboard');
  });

  it('links every project on the two Work shelves to its own page', async () => {
    const html = renderToStaticMarkup(<Shelf />);
    const pages = (await generateStaticParams()).map(({ slug }) => slug);
    const linked = [...html.matchAll(/href="\/projects\/([^"]+)"/g)].map((match) => match[1]);
    expect(linked).toHaveLength(15);
    // The analytics overview is the last card under Other projects.
    expect(linked.at(-1)).toBe('data-analytics-portfolio');
    for (const slug of linked) expect(pages, slug).toContain(slug);
    // Accountability Partner has no write-up: its card opens the habits board.
    expect(html).toContain('href="/apps/accountability-partner"');
    expect(html).toContain('Other projects');
  });

  it('renders all six board pictures in the public shelf', () => {
    const html = renderToStaticMarkup(<Shelf />);
    for (const id of ['invoz', 'syncloom', 'pilaster', 'fitness', 'job-tracker', 'elucy']) {
      const file = '/images/board/' + id + '.webp';
      expect(html).toContain(file);
      expect(existsSync(join(process.cwd(), 'public', file))).toBe(true);
    }
  });
});
