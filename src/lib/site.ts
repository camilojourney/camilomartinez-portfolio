import board from '@/data/board.json'

export const baseUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
  'https://camilomartinez.co';

/** Public contact and profile links. One owner for every page, footer and the chat fallback. */
export const EMAIL = 'juancamilomabe@gmail.com';
/** The owner's mobile number, as dialed and as printed. The contact file in public/ saves the same one. */
export const PHONE = '+19173599960';
export const PHONE_SHOWN = '+1 917 359 9960';
export const MAILTO = `mailto:${EMAIL}?subject=AI%20Engineer%20Opportunity`;
export const LINKEDIN = 'https://www.linkedin.com/in/camilomartinez-ai/';
export const GITHUB = 'https://github.com/camilojourney';
export const X_PROFILE = 'https://x.com/camilojourney';

/**
 * How the owner names and describes himself. The review board owns the words; every page, the
 * footer, the page titles and the chat fallback read them here so they cannot drift apart.
 */
export const SITE_NAME = board.copy.name;
export const IDENTITY = board.copy.lede;
/** The short form of the identity, for titles: the role without what it does. */
export const ROLE = IDENTITY.split(' who ')[0] ?? IDENTITY;
export const OPEN_TO = board.copy.caption;
export const PLACE = board.copy.captionTail;
