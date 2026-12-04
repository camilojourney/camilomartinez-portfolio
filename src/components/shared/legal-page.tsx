import PageShell from '@/components/shared/page-shell'
import { EMAIL } from '@/lib/site'

/** The frame both legal pages share: the title, then the date the text last changed, then the text. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <PageShell maxWidth="narrow">
      <header className="rise-in border-b border-line pb-8 md:pb-10">
        <h1 className="display">{title}</h1>
        <p className="caption mt-4">Last updated: {updated}</p>
      </header>
      <div className="prose pt-8 md:pt-10">{children}</div>
    </PageShell>
  )
}

/** Who to write to about either page. */
export function LegalContact() {
  return (
    <p>
      Camilo Martinez<br />
      {EMAIL}<br />
      camilomartinez.co
    </p>
  )
}
