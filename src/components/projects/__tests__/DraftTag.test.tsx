import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import DraftTag from '@/components/projects/DraftTag'

describe('DraftTag', () => {
  it('renders a visible draft tag for a draft line', () => {
    expect(renderToStaticMarkup(<DraftTag line={{ text: 'x', status: 'draft' }} />)).toBe(
      '<span class="draft-tag">draft</span>',
    )
  })

  it('renders nothing for a final line', () => {
    expect(renderToStaticMarkup(<DraftTag line={{ text: 'x', status: 'final' }} />)).toBe('')
  })
})
