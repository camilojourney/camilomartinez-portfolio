import PageShell from '@/components/shared/page-shell'
import { EMAIL } from '@/lib/site'

export default function TermsOfServicePage() {
  return (
    <PageShell maxWidth="narrow">
      <header className="rise-in border-b border-line pb-8 md:pb-10">
        <h1 className="display">Terms of Service</h1>
        <p className="caption mt-4">Last updated: 30 November 2026</p>
      </header>
      <div className="prose pt-8 md:pt-10">
          <section>
            <h2>1. What this site is</h2>
            <p>
              camilomartinez.co is the personal portfolio of Camilo Martinez. By using it you agree to these terms. If
              you do not agree, please do not use the site.
            </p>
          </section>

          <section>
            <h2>2. The work shown here</h2>
            <p>
              The text, images and case studies are mine unless a page says otherwise. Group projects name the people I
              worked with. Code linked on GitHub is covered by the licence in each repository.
            </p>
            <p>
              You are welcome to link to any page and to quote it with credit. Please do not copy the site as a whole
              or present the work as your own.
            </p>
          </section>

          <section>
            <h2>3. Demos, dashboards and the chat</h2>
            <p>
              The live demos, dashboards and the chat are offered as they are. They can be wrong, out of date or
              offline. The chat is an AI and can make mistakes, so check anything that matters with me directly.
            </p>
            <p>The health and training numbers are my personal record. They are not medical or training advice.</p>
          </section>

          <section>
            <h2>4. Fair use</h2>
            <p>
              Please do not flood the chat or the site with automated requests, try to break them, or use them to harm
              others. I may limit or block use that does.
            </p>
          </section>

          <section>
            <h2>5. Downloads</h2>
            <p>Focus Time is a free download offered as it is. You install and use it at your own risk.</p>
          </section>

          <section>
            <h2>6. Links to other sites</h2>
            <p>I link to sites I do not control and am not responsible for what is on them.</p>
          </section>

          <section>
            <h2>7. No warranty</h2>
            <p>
              The site is provided as it is, with no promise that it is complete, correct or always available. As far
              as the law allows, I am not liable for loss that comes from using it.
            </p>
          </section>

          <section>
            <h2>8. Changes and law</h2>
            <p>
              I may update these terms, and the date at the top changes when I do. These terms are governed by the laws
              of the State of New York, United States.
            </p>
          </section>

          <section>
            <h2>9. Contact</h2>
            <p>
              Camilo Martinez<br />
              {EMAIL}<br />
              camilomartinez.co
            </p>
          </section>
      </div>
    </PageShell>
  )
}
