import { describe, expect, it } from 'vitest'
import { countTopics, parseTopics, postsOnTopic, topicSlug } from '@/lib/blog-topics'

describe('the topics a post is filed under', () => {
  it('reads them from one comma-separated line', () => {
    expect(parseTopics('AI, Philosophy')).toEqual(['AI', 'Philosophy'])
    expect(parseTopics('Personal philosophy')).toEqual(['Personal philosophy'])
  })

  it('gives none for a post that names none', () => {
    expect(parseTopics(undefined)).toEqual([])
    expect(parseTopics('')).toEqual([])
    expect(parseTopics(' , ,')).toEqual([])
  })

  it('drops stray spaces and a topic written twice', () => {
    expect(parseTopics('  AI ,, ai , Philosophy ')).toEqual(['AI', 'Philosophy'])
  })
})

describe('a topic in a link', () => {
  it('is lower case with hyphens, and keeps no accents or symbols', () => {
    expect(topicSlug('AI')).toBe('ai')
    expect(topicSlug('Personal philosophy')).toBe('personal-philosophy')
    expect(topicSlug('Filosofía')).toBe('filosofia')
    expect(topicSlug('  C++ / Rust ')).toBe('c-rust')
  })
})

describe('the topic filter', () => {
  const posts = [
    { slug: 'both', topics: ['AI', 'Philosophy'] },
    { slug: 'ai-only', topics: ['AI'] },
    { slug: 'unfiled', topics: [] },
    { slug: 'thoughts', topics: ['philosophy'] },
    { slug: 'tools', topics: ['Tools'] },
    { slug: 'more', topics: ['Philosophy', 'Tools'] },
  ]

  it('lists each topic once with how many posts it has, the fullest first and ties by name', () => {
    expect(countTopics(posts)).toEqual([
      { name: 'Philosophy', slug: 'philosophy', count: 3 },
      { name: 'AI', slug: 'ai', count: 2 },
      { name: 'Tools', slug: 'tools', count: 2 },
    ])
    expect(countTopics([])).toEqual([])
  })

  it('shows a post about two topics under both, and an unfiled post under neither', () => {
    expect(postsOnTopic(posts, 'ai').map((p) => p.slug)).toEqual(['both', 'ai-only'])
    expect(postsOnTopic(posts, 'philosophy').map((p) => p.slug)).toEqual(['both', 'thoughts', 'more'])
    expect(postsOnTopic(posts, 'tools').map((p) => p.slug)).toEqual(['tools', 'more'])
    expect(postsOnTopic(posts, 'nothing')).toEqual([])
  })
})
