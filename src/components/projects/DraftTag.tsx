import { isDraftTagged, type CopyLine } from '@/data/signal-path-copy'

/** Dashed "draft" tag shown next to a copy line the owner has not signed off. Renders nothing for final copy. */
export default function DraftTag({ line }: { line: CopyLine }) {
  if (!isDraftTagged(line)) return null
  return <span className="draft-tag">draft</span>
}
