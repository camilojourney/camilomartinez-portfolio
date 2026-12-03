import { test, expect } from '@playwright/test';

test('retired public API routes are unavailable', async ({ request }) => {
  for (const path of ['/api/chatbot/context', '/api/weekly-habits']) {
    expect((await request.get(path)).status()).toBe(404);
  }
  for (const path of ['/api/tools/social-generate', '/api/chat/evaluate']) {
    expect((await request.post(path)).status()).toBe(404);
  }
});
