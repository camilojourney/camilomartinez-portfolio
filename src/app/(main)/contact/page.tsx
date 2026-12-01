import { Metadata } from 'next'
import ConnectCard from '@/components/features/connect/ConnectCard'
import ContactPopup from '@/components/features/connect/ContactPopup'
import PageShell from '@/components/shared/page-shell'
import { baseUrl, EMAIL, GITHUB, IDENTITY, LINKEDIN, MAILTO, OPEN_TO, PLACE, SITE_NAME, X_PROFILE } from '@/lib/site'

const CONTACT_DESCRIPTION = `Get in touch with ${SITE_NAME}. ${IDENTITY} ${OPEN_TO}, ${PLACE}.`

export const metadata: Metadata = {
  title: 'Contact',
  description: CONTACT_DESCRIPTION,
  openGraph: {
    title: `Contact | ${SITE_NAME}`,
    description: CONTACT_DESCRIPTION,
    url: `${baseUrl}/contact`,
    images: [{ url: `${baseUrl}/og?title=${encodeURIComponent('Get in Touch')}` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Contact | ${SITE_NAME}`,
    description: CONTACT_DESCRIPTION,
  },
}

/** Each line restates the owner's public profile; add nothing the profile does not say. */
const bring = [
  { label: 'AI evaluation', detail: 'Tests and benchmarks for AI workflows, scored with rubrics and LLM judges before human review.' },
  { label: 'Implementation', detail: 'A workflow mapped into steps, the AI that runs it configured and tested, the APIs connected and failures made visible.' },
  { label: 'Data analysis', detail: 'Operating data in SQL and Python, KPIs, dashboards and decisions. MS in Business Analytics, Baruch College.' },
  { label: 'New York City', detail: 'Available immediately. On site, hybrid or US remote.' },
]

export default function ContactPage() {
  return (
    <PageShell currentPage="contact" maxWidth="wide">
      <header className="rise-in grid gap-10 border-b border-line pb-12 md:grid-cols-12 md:gap-12 md:pb-16">
        <div className="md:col-span-7">
          <h1 className="display">Let&apos;s talk</h1>
          <p className="lede mt-6">
            {OPEN_TO}. Email is the fastest way to reach me.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={MAILTO} className="btn-primary">
              Email {EMAIL}
            </a>
            <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className="btn-secondary">
              Connect on LinkedIn
            </a>
          </div>
        </div>
        <dl className="facts self-end md:col-span-5">
          <dt>Location</dt>
          <dd>New York City, NY</dd>
          <dt>Availability</dt>
          <dd>
            <span className="status status-live text-ink">Open to opportunities</span>
          </dd>
          <dt>Best contact</dt>
          <dd>Email or LinkedIn</dd>
          <dt>Elsewhere</dt>
          <dd className="flex flex-wrap gap-x-4 gap-y-1">
            <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="link">
              GitHub
            </a>
            <a href={X_PROFILE} target="_blank" rel="noopener noreferrer" className="link">
              X
            </a>
          </dd>
        </dl>
      </header>

      <section className="py-12 md:py-16" aria-labelledby="bring-heading">
        <h2 id="bring-heading" className="title-lg">What I bring</h2>
        <dl className="row-list mt-6">
          {bring.map((b) => (
            <div key={b.label} className="grid gap-1 py-5 md:grid-cols-12 md:gap-8">
              <dt className="title-sm md:col-span-4">{b.label}</dt>
              <dd className="body-muted md:col-span-8">{b.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-line py-12 md:py-16" aria-label="Save my contact">
        <p className="body-muted max-w-xl">Take my details with you: a contact card for your phone, my number, email, LinkedIn and Instagram.</p>
        <div className="mt-6">
          <ContactPopup label="Save my contact" titleId="contact-card-name">
            <ConnectCard heading="h2" headingId="contact-card-name" />
          </ContactPopup>
        </div>
      </section>
    </PageShell>
  )
}
