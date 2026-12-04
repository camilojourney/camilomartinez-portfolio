import Image from 'next/image'
import Link from 'next/link'
import { ArrowDownToLine, ArrowUpRight, ContactRound, Instagram, Linkedin, Mail, Phone } from 'lucide-react'
import { EMAIL, IDENTITY, LINKEDIN, PHONE, PHONE_SHOWN, ROLE, SITE_NAME } from '@/lib/site'

const CONTACT_FILE = 'juan-camilo-martinez-contact.vcf'

// Every row is one press: save the contact, call, write, or open a profile.
const rows = [
  { label: 'Save my contact', detail: 'One press adds me to your phone', href: `/${CONTACT_FILE}`, Icon: ContactRound, kind: 'save' },
  { label: 'Call or text', detail: PHONE_SHOWN, href: `tel:${PHONE}`, Icon: Phone, kind: 'here' },
  { label: 'Email me', detail: EMAIL, href: `mailto:${EMAIL}`, Icon: Mail, kind: 'here' },
  { label: 'Connect on LinkedIn', detail: '@camilomartinez-ai', href: LINKEDIN, Icon: Linkedin, kind: 'away' },
  { label: 'Follow on Instagram', detail: '@camiloexperience', href: 'https://www.instagram.com/camiloexperience/', Icon: Instagram, kind: 'away' },
] as const

/**
 * The owner's contact card: photo, name and the ways to keep in touch.
 * The /connect page shows it alone behind a QR code; Contact shows it in a popup.
 * `heading` is the level of the name, `headingId` lets a popup take the name as its title,
 * and `contactLink` adds the way to the Contact page, for the card that stands alone.
 */
export default function ConnectCard({
  heading: Heading = 'h1',
  headingId,
  contactLink = false,
}: {
  heading?: 'h1' | 'h2'
  headingId?: string
  contactLink?: boolean
}) {
  return (
    <>
      <div className="mb-6 text-center">
        <Image
          src="/vcard/juan-camilo-contact.jpg"
          alt={SITE_NAME}
          width={88}
          height={88}
          priority
          className="mx-auto mb-4 h-22 w-22 rounded-full border border-line object-cover"
        />
        <p className="caption mb-2">Quick connect</p>
        <Heading id={headingId} className={Heading === 'h1' ? 'display' : 'title-lg'}>{SITE_NAME}</Heading>
        <p className="body-muted mx-auto mt-3 max-w-xs">
          {IDENTITY}
        </p>
      </div>

      <div className="space-y-3" aria-label="Quick contact links">
        {rows.map(({ label, detail, href, Icon, kind }) => {
          const save = kind === 'save'
          const away = kind === 'away'
          const ActionIcon = save ? ArrowDownToLine : ArrowUpRight

          return (
            <a
              key={label}
              href={href}
              target={away ? '_blank' : undefined}
              rel={away ? 'noopener noreferrer' : undefined}
              download={save ? CONTACT_FILE : undefined}
              className={`group flex items-center justify-between rounded-xl border px-4 py-3.5 transition-colors sm:px-5 ${
                save
                  ? 'border-ink bg-ink text-page hover:bg-accent hover:text-accent-ink'
                  : 'border-line bg-surface/75 text-ink backdrop-blur-sm hover:border-ink'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3 sm:gap-4">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                    save ? 'bg-page/15' : 'bg-surface-2'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block text-base font-semibold leading-tight">{label}</span>
                  <span className={`mt-1 block break-words text-sm ${save ? 'opacity-70' : 'text-muted'}`}>{detail}</span>
                </span>
              </span>
              <ActionIcon className="h-5 w-5 shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          )
        })}
      </div>

      {contactLink && (
        <p className="mt-6 text-center">
          <Link href="/contact" className="link-quiet mobile-link-target inline-flex items-center text-sm underline underline-offset-4">
            Open my contact page
          </Link>
        </p>
      )}
      <p className={`caption text-center text-xs ${contactLink ? 'mt-2' : 'mt-6'}`}>New York City · {ROLE}</p>
    </>
  )
}
