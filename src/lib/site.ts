export const baseUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
  'https://camilomartinez.co';

/** Public contact and profile links. One owner for every page, footer and the chat fallback. */
export const EMAIL = 'juancamilomabe@gmail.com';
/** Host of this site. A link to any other host, subdomains included, leaves the site. */
export const SITE_HOST = 'camilomartinez.co';
/** One owner for every mail link: the subject is always encoded the same way. */
export const mailtoWithSubject = (subject: string) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;
export const MAILTO = mailtoWithSubject('AI Engineer Opportunity');
export const LINKEDIN = 'https://www.linkedin.com/in/camilomartinez-ai/';
export const GITHUB = 'https://github.com/camilojourney';
export const X_PROFILE = 'https://x.com/camilojourney';
