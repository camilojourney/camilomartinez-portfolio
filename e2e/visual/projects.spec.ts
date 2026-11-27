import { expect, test } from '@playwright/test';
import { diff } from '@argos-ci/iris';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { projects } from '../../src/data/projects';

// The CLI owns one isolated Chrome tab for this serial, local-only suite.
// No Argos reporter, credentials, network comparison or automatic re-baselining.
test.describe.configure({ mode: 'default' });
const extra = ['ai-content-creator', 'ai-coaching-app', 'data-analytics-portfolio', 'rag-system', 'social-media-pipeline', 'trading-bot'];
const routes = ['projects', ...new Set([...projects.map(p => p.slug), ...extra])];
const goldens = join(__dirname, 'baselines');

// Separate profile names don't guarantee different bridge ports. Let the OS
// choose a free loopback port rather than hashing into AXI's small fixed range.
async function availableBridgePort() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const address = socket.address();
  await new Promise<void>((resolve, reject) => socket.close(error => error ? reject(error) : resolve()));
  if (!address || typeof address === 'string') throw new Error('No loopback port allocated');
  return String(address.port);
}

// Chrome can reuse a previously decoded, wider srcset candidate even when every
// DOM rectangle is unchanged. Keep the first-visit cache for each layout separate.
for (const width of [1440, 390]) for (const group of ['catalogue', 'stories'] as const) test.describe(`${group} at ${width}`, () => {
  let browser: NodeJS.ProcessEnv | undefined;
  function axi(args: string[], input?: string) {
    if (!browser) throw new Error('Isolated browser has not been initialized');
    return execFileSync('chrome-devtools-axi', args, { env: browser, input, encoding: 'utf8', timeout: 35_000, maxBuffer: 2_000_000 });
  }
  let ownsBlankTab = false;
  test.beforeAll(async ({ baseURL }) => {
    if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) throw new Error('Use a loopback preview');
    const parent = process.env.CHROME_DEVTOOLS_AXI_USER_DATA_DIR;
    const session = process.env.CHROME_DEVTOOLS_AXI_SESSION;
    if (!parent || !session || ['AUTO_CONNECT', 'BROWSER_URL', 'MCP_SERVER_URL', 'PORT'].some(key => process.env[`CHROME_DEVTOOLS_AXI_${key}`])) throw new Error('A fresh, named local profile is required; never attach to an existing browser');
    mkdirSync(parent, { recursive: true });
    const profile = mkdtempSync(join(parent, 'visual-'));
    browser = { ...process.env, CHROME_DEVTOOLS_AXI_USER_DATA_DIR: profile, CHROME_DEVTOOLS_AXI_SESSION: `${session}-${basename(profile)}`, CHROME_DEVTOOLS_AXI_PORT: await availableBridgePort() };
    try {
      axi(['start']);
    } catch (error) {
      // AXI prints its attributed startup error to stdout, not stderr.
      if (error instanceof Error && 'stdout' in error) throw new Error(`AXI start on port ${browser.CHROME_DEVTOOLS_AXI_PORT}: ${String(error.stdout).trim()}`, { cause: error });
      throw error;
    }
    const pages = axi(['pages']).split('\nhelp[')[0].trim();
    const blank = /^pages\[1\]\{id,url,selected\}:\r?\n\s*(\d+),about:blank,(?:false|true)$/.exec(pages);
    if (!blank) throw new Error('Refusing to select a tab: expected only one blank page in the new profile');
    ownsBlankTab = true;
    axi(['selectpage', blank[1]]);
    axi(['open', new URL('/manifest.json', baseURL).href]);
    expect(axi(['run'], 'console.log(await page.eval(() => location.origin));').trim()).toBe(new URL(baseURL).origin);
  });
  test.afterAll(() => { if (ownsBlankTab) axi(['stop']); });

for (const theme of ['light', 'dark']) {
  for (const slug of routes.filter(slug => (slug === 'projects') === (group === 'catalogue'))) test(`${slug} ${width} ${theme}`, async ({ baseURL }, info) => {
    test.setTimeout(75_000);
    axi(['emulate', '--viewport', `${width}x${width === 390 ? 844 : 900}x1`, '--color-scheme', theme]);
    const path = slug === 'projects' ? '/projects' : `/projects/${slug}`;
    const result = axi(['run'], `
      await page.eval(() => localStorage.setItem('theme', '${theme}'));
      const response = await page.open(${JSON.stringify(baseURL + path)});
      const state = await page.eval(async () => {
        await document.fonts.ready;
        const root = document.querySelector('[aria-label="Project catalogue"], .project-study, [aria-label="Project story"]');
        if (!root) return { missing: true };
        const images = Array.from(root.querySelectorAll('img'));
        for (const img of images) img.loading = 'eager';
        await Promise.all(images.map(img => img.decode()));
        return { captureHeight: Math.ceil(root.getBoundingClientRect().bottom + scrollY + 260),
          width: innerWidth, theme: document.documentElement.dataset.theme,
          overflow: document.documentElement.scrollWidth > innerWidth,
          contact: /[\\w.+-]+@[\\w.-]+\\.\\w+/.test(root.innerText), loaded: images.every(i => i.naturalWidth > 0) };
      });
      console.log(JSON.stringify({ status: response.status, ...state }));
    `);
    const { captureHeight, ...state } = JSON.parse(result.trim());
    expect(state).toEqual({ status: 200, width, theme, overflow: false, contact: false, loaded: true });
    // Keep the real sticky navigation above the component and chat below it.
    // Chrome otherwise scrolls a tall element behind both when cropping by UID.
    axi(['emulate', '--viewport', `${width}x${captureHeight}x1`, '--color-scheme', theme]);
    const selections = axi(['run'], `console.log(JSON.stringify(await page.eval(async () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const root = document.querySelector('[aria-label="Project catalogue"], .project-study, [aria-label="Project story"]');
      // A viewport change can trigger a second srcset selection after the first decode.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const images = [...root.querySelectorAll('img')];
      await Promise.all(images.map(image => image.decode()));
      const region = root.getBoundingClientRect();
      return images.map(i => {
        const rect = i.getBoundingClientRect();
        return { source: i.currentSrc, natural: [i.naturalWidth, i.naturalHeight], rect: [rect.x - region.x, rect.y - region.y, rect.width, rect.height] };
      });
    })));`);
    await info.attach('local-image-selection', { body: selections.trim(), contentType: 'application/json' });
    const snapshot = axi(['snapshot', '--full']);
    const ref = snapshot.match(/uid=([^ ]+) (?:region "Project (?:catalogue|story)"|article "[^"\n]+ case study")/);
    expect(ref, 'Visible project region').not.toBeNull();
    const file = `${slug}-${width}-${theme}.png`;
    const actual = info.outputPath(file);
    axi(['screenshot', actual, '--uid', `@${ref![1]}`]);
    const baseline = join(goldens, file);
    if (process.env.RECORD_PROJECT_BASELINES === '1') {
      mkdirSync(goldens, { recursive: true });
      if (!existsSync(baseline)) copyFileSync(actual, baseline);
    }
    expect(existsSync(baseline), `Missing reviewed baseline: ${file}`).toBe(true);
    const comparison = await diff(baseline, actual, { exactScore: true, output: info.outputPath('difference.png') });
    expect(comparison.diffPixels, file).toBe(0);
  });
}
});
