import { describe, expect, it } from 'vitest';

import { identifyVisitor } from '../visitor';

const SECRET = 'a-test-secret-of-at-least-32-chars';
const env = { CHAT_VISITOR_SECRET: SECRET, VERCEL: '1', NODE_ENV: 'production' };

const request = (headers: Record<string, string> = {}) => new Request('https://example.test/api/chat', { headers });
/** The request a browser sends next, after it stored the cookie it was given. */
const returning = (cookie: string, headers: Record<string, string> = {}) => request({ cookie: cookie.split(';')[0]!, ...headers });

describe('telling visitors apart', () => {
  it('cannot identify anyone without a long enough secret', () => {
    expect(identifyVisitor(request(), {})).toBeNull();
    expect(identifyVisitor(request(), { CHAT_VISITOR_SECRET: 'short' })).toBeNull();
  });

  it('recognises a visitor who returns with the cookie it issued', () => {
    const first = identifyVisitor(request(), env)!;
    const second = identifyVisitor(returning(first.cookie), env)!;
    expect(second.visitorKey).toBe(first.visitorKey);
  });

  it('treats a new browser as a new visitor', () => {
    expect(identifyVisitor(request(), env)!.visitorKey).not.toBe(identifyVisitor(request(), env)!.visitorKey);
  });

  it('ignores a cookie it did not sign, so a visitor cannot pick their own identity', () => {
    const real = identifyVisitor(request(), env)!;
    const [id, signature] = real.cookie.split(';')[0]!.split('=')[1]!.split('.') as [string, string];
    const forged = [
      `chat_visitor=${id}.${signature.replace(/.$/, signature.endsWith('0') ? '1' : '0')}`,
      `chat_visitor=${id}`,
      `chat_visitor=00000000-0000-4000-8000-000000000000.${signature}`,
      'chat_visitor=not-a-cookie',
    ];
    for (const cookie of forged) {
      expect(identifyVisitor(request({ cookie }), env)!.visitorKey).not.toBe(real.visitorKey);
    }
    // The same cookie signed under another secret is also refused.
    const other = identifyVisitor(returning(real.cookie), { ...env, CHAT_VISITOR_SECRET: `${SECRET}-other` })!;
    expect(other.cookie.split(';')[0]).not.toBe(real.cookie.split(';')[0]);
  });

  it('sets a cookie scripts cannot read, sent only to the chat route, for one week', () => {
    const { cookie } = identifyVisitor(request(), env)!;
    expect(cookie).toMatch(/^chat_visitor=[0-9a-f-]{36}\.[0-9a-f]{64}; /);
    for (const attribute of ['HttpOnly', 'SameSite=Lax', 'Path=/api/chat', 'Max-Age=604800', 'Secure']) {
      expect(cookie.split('; ')).toContain(attribute);
    }
    expect(identifyVisitor(request(), { ...env, NODE_ENV: 'development' })!.cookie).not.toContain('Secure');
  });

  it('stores keyed hashes, never the cookie value or the address', () => {
    const address = '203.0.113.7';
    const visitor = identifyVisitor(request({ 'x-vercel-forwarded-for': address }), env)!;
    const id = visitor.cookie.split('=')[1]!.split('.')[0]!;
    for (const key of [visitor.visitorKey, visitor.addressKey]) {
      expect(key).toMatch(/^[0-9a-f]{64}$/);
      expect(key).not.toContain(id);
      expect(key).not.toContain(address);
    }
  });

  it('groups visitors by the address Vercel reports', () => {
    const from = (address: string) => identifyVisitor(request({ 'x-vercel-forwarded-for': address }), env)!.addressKey;
    expect(from('203.0.113.7')).toBe(from('203.0.113.7'));
    expect(from('203.0.113.7')).not.toBe(from('203.0.113.8'));
    expect(from('2001:db8::1')).toBe(from('2001:db8::1'));
  });

  it('does not believe an address header a visitor can type', () => {
    const unverified = identifyVisitor(request(), env)!.addressKey;
    // x-forwarded-for is client-controlled; only Vercel's own header counts.
    expect(identifyVisitor(request({ 'x-forwarded-for': '203.0.113.7' }), env)!.addressKey).toBe(unverified);
    expect(identifyVisitor(request({ 'x-vercel-forwarded-for': 'not-an-address' }), env)!.addressKey).toBe(unverified);
    // Off Vercel nothing vouches for the header, so every request shares one bucket.
    const offVercel = { ...env, VERCEL: undefined };
    expect(identifyVisitor(request({ 'x-vercel-forwarded-for': '203.0.113.7' }), offVercel)!.addressKey).toBe(unverified);
  });
});
