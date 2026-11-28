/**
 * Topics on the blog. A post names its topics on one line of its front matter, `topics: 'AI, Philosophy'`,
 * and the blog offers one filter per topic. Two spellings that make the same link are one topic.
 */

export interface Topic {
  /** As first written in a post. */
  name: string
  /** As it appears in a link: /blog/topic/<slug>. */
  slug: string
  count: number
}

export function topicSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** The topics on a post's `topics:` line, in the order written, each once. */
export function parseTopics(raw: string | undefined): string[] {
  const seen = new Set<string>()
  return (raw ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => {
      const slug = topicSlug(name)
      if (!slug || seen.has(slug)) return false
      seen.add(slug)
      return true
    })
}

/** Every topic the posts name, with its number of posts: the fullest first, ties by name. */
export function countTopics(posts: readonly { topics: readonly string[] }[]): Topic[] {
  const found = new Map<string, Topic>()
  for (const post of posts) {
    for (const name of post.topics) {
      const slug = topicSlug(name)
      const topic = found.get(slug) ?? { name, slug, count: 0 }
      topic.count += 1
      found.set(slug, topic)
    }
  }
  return [...found.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

export function postsOnTopic<T extends { topics: readonly string[] }>(posts: readonly T[], slug: string): T[] {
  return posts.filter((post) => post.topics.some((name) => topicSlug(name) === slug))
}
