import { resolve } from 'node:path';
import { expect, type APIRequestContext } from '@playwright/test';

/** Serves the chart fixture page on a free port and resolves once it answers. */
export async function startChartFixture(request: APIRequestContext) {
  // Follow the actual bound port: another worktree may be exercising a different fixture.
  const { createViteServer } = await import('vitest/node');
  const server = await createViteServer({ root: resolve('e2e/fixtures/charts'), server: { host: '127.0.0.1', port: 0, hmr: false } });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === 'string') throw new Error('Chart fixture did not bind a TCP port');
  const url = `http://127.0.0.1:${address.port}`;
  await expect.poll(async () => (await request.get(url)).status(), { timeout: 30_000 }).toBe(200);
  return { url, close: () => server.close() };
}
