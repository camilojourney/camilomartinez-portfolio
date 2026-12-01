import PageShell from '@/components/shared/page-shell'
import { EMAIL } from '@/lib/site'

export default function TermsOfServicePage() {
  return (
    <PageShell maxWidth="narrow">
      <header className="rise-in border-b border-line pb-8 md:pb-10">
        <h1 className="display">Terms of Service</h1>
        <p className="caption mt-4">Last Updated: August 19, 2025</p>
      </header>
      <div className="prose pt-8 md:pt-10">
          <section>
            <h2>1. Agreement to Terms</h2>
            <p>
              By accessing our website at camilomartinez.co, you are agreeing to be bound by these Terms of Service, 
              all applicable laws and regulations, and agree that you are responsible for compliance with any applicable 
              local laws. If you do not agree with any of these terms, you are prohibited from using or accessing this site. 
              The materials contained in this website are protected by applicable copyright and trademark law.
            </p>
          </section>

          <section>
            <h2>2. Use License</h2>
            <p>
              Permission is granted to temporarily download one copy of the materials (information or software) on Camilo Martinez's 
              website for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, 
              and under this license you may not:
            </p>

            <ul>
              <li>Modify or copy the materials</li>
              <li>Use the materials for any commercial purpose, or for any public display (commercial or non-commercial)</li>
              <li>Attempt to decompile or reverse engineer any software contained on Camilo Martinez's website</li>
              <li>Remove any copyright or other proprietary notations from the materials</li>
              <li>Transfer the materials to another person or "mirror" the materials on any other server</li>
            </ul>

            <p>
              This license shall automatically terminate if you violate any of these restrictions and may be terminated by 
              Camilo Martinez at any time. Upon terminating your viewing of these materials or upon the termination of this license, 
              you must destroy any downloaded materials in your possession whether in electronic or printed format.
            </p>
          </section>

          <section>
            <h2>3. Disclaimer</h2>
            <p>
              The materials on Camilo Martinez's website are provided on an 'as is' basis. Camilo Martinez makes no warranties, 
              expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied 
              warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual 
              property or other violation of rights.
            </p>
            <p>
              Further, Camilo Martinez does not warrant or make any representations concerning the accuracy, likely results, 
              or reliability of the use of the materials on its website or otherwise relating to such materials or on any sites 
              linked to this site.
            </p>
          </section>

          <section>
            <h2>4. Limitations</h2>
            <p>
              In no event shall Camilo Martinez or its suppliers be liable for any damages (including, without limitation, 
              damages for loss of data or profit, or due to business interruption) arising out of the use or inability to 
              use the materials on Camilo Martinez's website, even if Camilo Martinez or a Camilo Martinez authorized 
              representative has been notified orally or in writing of the possibility of such damage. Because some jurisdictions 
              do not allow limitations on implied warranties, or limitations of liability for consequential or incidental 
              damages, these limitations may not apply to you.
            </p>
          </section>

          <section>
            <h2>5. Accuracy of Materials</h2>
            <p>
              The materials appearing on Camilo Martinez's website could include technical, typographical, or photographic 
              errors. Camilo Martinez does not warrant that any of the materials on its website are accurate, complete or 
              current. Camilo Martinez may make changes to the materials contained on its website at any time without notice. 
              However, Camilo Martinez does not make any commitment to update the materials.
            </p>
          </section>

          <section>
            <h2>6. Links</h2>
            <p>
              Camilo Martinez has not reviewed all of the sites linked to its website and is not responsible for the contents 
              of any such linked site. The inclusion of any link does not imply endorsement by Camilo Martinez of the site. 
              Use of any such linked website is at the user's own risk.
            </p>
          </section>

          <section>
            <h2>7. Modifications</h2>
            <p>
              Camilo Martinez may revise these terms of service for its website at any time without notice. By using this website, 
              you are agreeing to be bound by the then current version of these terms of service.
            </p>
          </section>

          <section>
            <h2>8. Governing Law</h2>
            <p>
              These terms and conditions are governed by and construed in accordance with the laws of the United States, 
              and you irrevocably submit to the exclusive jurisdiction of the courts in that location.
            </p>
          </section>

          <section>
            <h2>9. User Data Rights</h2>
            <p>
              Users have the right to:
            </p>
            <ul>
              <li>Access their personal data</li>
              <li>Correct their personal data</li>
              <li>Delete their personal data</li>
              <li>Export their personal data</li>
              <li>Object to processing of their personal data</li>
              <li>Request restriction of processing their personal data</li>
            </ul>
            <p>
              To exercise any of these rights, please contact us using the information provided below.
            </p>
          </section>

          <section>
            <h2>10. Contact Us</h2>
            <p>
              If you have any questions about these Terms of Service, please contact us at:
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
