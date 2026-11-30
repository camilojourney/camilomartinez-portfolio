import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

const COOKIE_NAME = 'chat_visitor';
/** A week, the longest allowance a visitor has. */
const COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const MIN_SECRET_LENGTH = 32;

/**
 * Who is asking, as far as the limits need to know. Both keys are keyed hashes, so the ledger never
 * holds a cookie value or a network address, and neither can be worked back from what it stores.
 */
export interface Visitor {
  visitorKey: string;
  addressKey: string;
  /** The `Set-Cookie` value that keeps this visitor recognisable for the next request. */
  cookie: string;
}

type Env = Record<string, string | undefined>;

function hmac(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}

function cookieValue(request: Request): string {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE_NAME) return rest.join('=');
  }
  return '';
}

/** The visitor id from a cookie this server signed, or null for a missing or altered cookie. */
function signedId(raw: string, secret: string): string | null {
  const [id, signature] = raw.split('.');
  if (!id || !signature || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const expected = Buffer.from(hmac(secret, `cookie:${id}`));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}

/**
 * The address the request came from, only where the host vouches for it. Vercel overwrites
 * `x-vercel-forwarded-for` at its edge; anywhere else a client can type that header itself, so every
 * request shares one bucket instead of being trusted.
 */
function clientAddress(request: Request, env: Env): string {
  const forwarded = env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() : undefined;
  return forwarded && isIP(forwarded) ? forwarded : 'unverified';
}

/** Null when `CHAT_VISITOR_SECRET` is missing or short: without it nobody can be told apart. */
export function identifyVisitor(request: Request, env: Env = process.env): Visitor | null {
  const secret = env.CHAT_VISITOR_SECRET?.trim() ?? '';
  if (secret.length < MIN_SECRET_LENGTH) return null;

  const id = signedId(cookieValue(request), secret) ?? randomUUID();
  const attributes = ['HttpOnly', 'SameSite=Lax', 'Path=/api/chat', `Max-Age=${COOKIE_MAX_AGE_SECONDS}`];
  if (env.NODE_ENV === 'production') attributes.push('Secure');

  return {
    visitorKey: hmac(secret, `visitor:${id}`),
    addressKey: hmac(secret, `address:${clientAddress(request, env)}`),
    cookie: `${COOKIE_NAME}=${id}.${hmac(secret, `cookie:${id}`)}; ${attributes.join('; ')}`,
  };
}
