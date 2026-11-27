import { EMAIL, OPEN_TO } from '@/lib/site';

export const RECRUITER_FACTS = {
  // The board's caption reads "Open to <roles>"; the chat sentence supplies its own "open to".
  targetRoles: OPEN_TO.replace(/^Open to /, ''),
  location: 'NYC',
  workModes: 'remote/hybrid teams',
  email: EMAIL,
} as const;

export const CHAT_UNAVAILABLE_RECRUITER_FALLBACK =
  `AI service is temporarily unavailable, but here is the direct answer: Camilo is open to ${RECRUITER_FACTS.targetRoles} in ${RECRUITER_FACTS.location}, including ${RECRUITER_FACTS.workModes}. Reach him at [${RECRUITER_FACTS.email}](mailto:${RECRUITER_FACTS.email}).`;
