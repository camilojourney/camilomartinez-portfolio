import PageShell from '@/components/shared/page-shell'
import { EMAIL } from '@/lib/site'

export default function PrivacyPolicyPage() {
  return (
    <PageShell maxWidth="narrow">
      <header className="rise-in border-b border-line pb-8 md:pb-10">
        <h1 className="display">Privacy Policy</h1>
        <p className="caption mt-4">Last updated: 30 November 2026</p>
      </header>
      <div className="prose pt-8 md:pt-10">
          <section>
            <h2>1. The short version</h2>
            <p>
              This is the personal portfolio of Camilo Martinez. Visitors have no accounts here. There are no ads and
              nothing is for sale. The site collects very little about you, and this page lists all of it.
            </p>
          </section>

          <section>
            <h2>2. What the site collects when you visit</h2>
            <ul>
              <li>
                <strong>Visit counts.</strong> Vercel Web Analytics and Speed Insights count page views and measure
                loading speed. They do not use cookies and do not identify you.
              </li>
              <li>
                <strong>Server logs.</strong> The hosting companies keep standard request logs, which include your IP
                address, for security and to fix problems.
              </li>
              <li>
                <strong>Your theme choice.</strong> Light or dark is saved in your own browser. It is never sent to me.
              </li>
            </ul>
          </section>

          <section>
            <h2>3. The chat</h2>
            <p>
              If you use the chat, the text you type is sent to an AI provider (Groq or OpenAI) to write the answer.
              The chat does not ask who you are, and it limits how many messages one address can send per minute.
              Please do not type anything private into it.
            </p>
          </section>

          <section>
            <h2>4. Email</h2>
            <p>If you email me, I receive your address and what you write. I use it only to reply.</p>
          </section>

          <section>
            <h2>5. The health and training data here is mine</h2>
            <p>
              The fitness dashboard, the habits board and the Astoria map show my own WHOOP and Strava data, which I
              chose to publish. Only my own accounts can be connected to this site. It does not collect health or
              activity data from visitors.
            </p>
          </section>

          <section>
            <h2>6. Focus Time</h2>
            <p>The Focus Time app keeps its data on your computer. It sends nothing to this site.</p>
          </section>

          <section>
            <h2>7. Companies involved</h2>
            <ul>
              <li>Vercel: hosting and visit counts.</li>
              <li>Render: the backend and the Uber NYC dashboard.</li>
              <li>Groq or OpenAI: answers in the chat.</li>
              <li>WHOOP and Strava: the source of my own data.</li>
              <li>GitHub: the code and the Focus Time download.</li>
            </ul>
          </section>

          <section>
            <h2>8. Links to other sites</h2>
            <p>Project pages link to other sites. Their privacy rules apply there, not this page.</p>
          </section>

          <section>
            <h2>9. Your choices</h2>
            <p>Ask me what I hold about you, or ask me to delete it, and I will answer by email.</p>
          </section>

          <section>
            <h2>10. Children</h2>
            <p>
              This site is not meant for children under 13 and does not knowingly collect information from them.
            </p>
          </section>

          <section>
            <h2>11. Changes and contact</h2>
            <p>If this page changes, the date at the top changes with it.</p>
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
