/**
 * Copy in the home hero that the owner has not signed off.
 *
 * A line with `status: 'draft'` shows a dashed "draft" tag next to it on the page, so it cannot be
 * mistaken for final copy. To finish a line: replace its text and set its status to 'final'.
 */

export type CopyStatus = 'draft' | 'final'

export interface CopyLine {
  text: string
  status: CopyStatus
}

export const isDraftTagged = (line: CopyLine) => line.status === 'draft'

/**
 * DRAFT PLACEHOLDER, the owner replaces it: the one line saying what teams struggle with.
 * It is a first reading of the local evidence note (firstmate data/portfolio-hero-entangled-20261122/
 * struggles.md), not a decided framing. Keep it to one line; the hero has no other draft copy.
 */
export const HERO_PROBLEM_LINE: CopyLine = {
  text: 'Trying AI is easy. Getting it into the daily work, and showing it helped, is where teams get stuck.',
  status: 'draft',
}
