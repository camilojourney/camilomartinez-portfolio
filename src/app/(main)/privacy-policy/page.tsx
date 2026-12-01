import PageShell from '@/components/shared/page-shell'
import { EMAIL } from '@/lib/site'

export default function PrivacyPolicyPage() {
  return (
    <PageShell maxWidth="narrow">
      <header className="rise-in border-b border-line pb-8 md:pb-10">
        <h1 className="display">Privacy Policy</h1>
        <p className="caption mt-4">Last Updated: August 19, 2025</p>
      </header>
      <div className="prose pt-8 md:pt-10">
          <section>
            <h2>1. Introduction</h2>
            <p>
              Welcome to Camilo Martinez's portfolio website. This Privacy Policy explains how we collect, use, disclose, 
              and safeguard your information when you visit our website at camilomartinez.co, including any other media form, 
              media channel, mobile website, or mobile application related or connected thereto (collectively, the "Site").
            </p>
            <p>
              Please read this Privacy Policy carefully. If you do not agree with the terms of this Privacy Policy, please do not access the Site.
            </p>
          </section>

          <section>
            <h2>2. Collection of Your Information</h2>
            <p>
              We may collect information about you in a variety of ways. The information we may collect via the Site includes:
            </p>
            <h3>Personal Data</h3>
            <p>
              Personally identifiable information, such as your name and email address, that you voluntarily give to us when you
              choose to participate in various activities related to the Site, such as message boards, online chat, contact forms,
              and surveys. You are under no obligation to provide us with personal information of any kind, however, your refusal
              to do so may prevent you from using certain features of the Site.
            </p>

            <h3>Derivative Data</h3>
            <p>
              Information our servers automatically collect when you access the Site, such as your IP address, your browser type,
              your operating system, your access times, and the pages you have viewed directly before and after accessing the Site.
            </p>

            <h3>Third-Party Data</h3>
            <p>
              Information from third parties, such as personal information or network friends, if you connect your account to the third party
              and grant the Site permission to access this information.
            </p>
          </section>

          <section>
            <h2>3. Use of Your Information</h2>
            <p>
              Having accurate information about you permits us to provide you with a smooth, efficient, and customized experience.
              Specifically, we may use information collected about you via the Site to:
            </p>

            <ul>
              <li>Create and manage your account</li>
              <li>Compile anonymous statistical data and analysis for use internally</li>
              <li>Deliver targeted advertising, newsletters, and other information regarding promotions and the Site to you</li>
              <li>Email you regarding your account</li>
              <li>Fulfill and manage purchases, orders, payments, and other transactions related to the Site</li>
              <li>Generate a personal profile about you to make future visits to the Site more personalized</li>
              <li>Increase the efficiency and operation of the Site</li>
              <li>Notify you of updates to the Site</li>
              <li>Offer new products, services, and/or recommendations to you</li>
              <li>Perform other business activities as needed</li>
              <li>Process payments and refunds</li>
              <li>Resolve disputes and troubleshoot problems</li>
              <li>Respond to product and customer service requests</li>
              <li>Send you a newsletter</li>
            </ul>
          </section>

          <section>
            <h2>4. Disclosure of Your Information</h2>
            <p>
              We may share information we have collected about you in certain situations. Your information may be disclosed as follows:
            </p>

            <h3>By Law or to Protect Rights</h3>
            <p>
              If we believe the release of information about you is necessary to respond to legal process, to investigate or remedy potential
              violations of our policies, or to protect the rights, property, and safety of others, we may share your information as permitted or
              required by any applicable law, rule, or regulation.
            </p>

            <h3>Third-Party Service Providers</h3>
            <p>
              We may share your information with third parties that perform services for us or on our behalf, including payment processing,
              data analysis, email delivery, hosting services, customer service, and marketing assistance.
            </p>

            <h3>Online Postings</h3>
            <p>
              When you post comments, contributions or other content to the Site, your posts may be viewed by all users and may be publicly
              distributed outside the Site in perpetuity.
            </p>
          </section>

          <section>
            <h2>5. Security of Your Information</h2>
            <p>
              We use administrative, technical, and physical security measures to help protect your personal information.
              While we have taken reasonable steps to secure the personal information you provide to us, please be aware that
              despite our efforts, no security measures are perfect or impenetrable, and no method of data transmission can be
              guaranteed against any interception or other type of misuse.
            </p>
          </section>

          <section>
            <h2>6. Policy for Children</h2>
            <p>
              We do not knowingly solicit information from or market to children under the age of 13. If you become aware of any
              data we have collected from children under age 13, please contact us using the contact information provided below.
            </p>
          </section>

          <section>
            <h2>7. Controls for Do-Not-Track Features</h2>
            <p>
              Most web browsers and some mobile operating systems include a Do-Not-Track ("DNT") feature or setting you can
              activate to signal your privacy preference not to have data about your online browsing activities monitored and collected.
              No uniform technology standard for recognizing and implementing DNT signals has been finalized. As such, we do not currently
              respond to DNT browser signals or any other mechanism that automatically communicates your choice not to be tracked online.
            </p>
          </section>

          <section>
            <h2>8. Changes to This Privacy Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. The updated version will be indicated by an updated
              "Last Updated" date and the updated version will be effective as soon as it is accessible. We encourage you to
              review this Privacy Policy frequently to be informed of how we are protecting your information.
            </p>
          </section>

          <section>
            <h2>9. Contact Us</h2>
            <p>
              If you have questions or comments about this Privacy Policy, please contact us at:
            </p>
            <p>
              Camilo Martinez<br />
              Email: {EMAIL}<br />
              Website: camilomartinez.co
            </p>
          </section>
      </div>
    </PageShell>
  )
}
