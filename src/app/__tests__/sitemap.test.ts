import { describe, expect, it } from 'vitest';

import { otherProjects, selectedProjects } from '@/data/projects';
import sitemap from '../sitemap';

const paths = async () => (await sitemap()).map((entry) => new URL(entry.url).pathname);

describe('sitemap', () => {
  it('emits only valid portfolio URLs', async () => {
    const entries = await sitemap();

    for (const entry of entries) {
      const parsed = new URL(entry.url);
      expect(parsed.origin).toBe('https://camilomartinez.co');
      expect(entry.url).not.toContain('https://camilomartinez.cohttps://');
    }
  });

  it('lists every project the Work page shows', async () => {
    const listed = await paths();
    for (const project of [...selectedProjects, ...otherProjects]) {
      expect(listed).toContain(project.caseStudyHref);
    }
  });

  it('lists the Terms beside the privacy policy', async () => {
    const listed = await paths();
    expect(listed).toContain('/terms-of-service');
    expect(listed).toContain('/privacy-policy');
  });

  it('leaves out addresses that only forward, and pages that were deleted', async () => {
    const listed = await paths();
    for (const gone of [
      '/live-data',
      '/tools',
      '/apps',
      '/projects/trading-bot',
      '/projects/ai-content-creator',
      '/projects/social-media-pipeline',
      '/projects/rag-system',
      '/projects/accountability-partner',
    ]) {
      expect(listed).not.toContain(gone);
    }
  });

  it('lists no address twice', async () => {
    const listed = await paths();
    expect(new Set(listed).size).toBe(listed.length);
  });
});
