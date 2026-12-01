import Image from 'next/image'
import { ArrowDownToLine, ArrowUpRight, ContactRound, Instagram, Linkedin } from 'lucide-react'
import { IDENTITY, LINKEDIN, ROLE, SITE_NAME } from '@/lib/site'

const profileLinks = [
  {
    label: 'Add to Contacts',
    handle: 'iPhone contact card',
    href: '/juan-camilo-martinez-contact.vcf',
    Icon: ContactRound,
    primary: true,
    download: true,
  },
  {
    label: 'Connect on LinkedIn',
    handle: 'camilomartinez-ai',
    href: LINKEDIN,
    Icon: Linkedin,
    primary: false,
    download: false,
    showAtPrefix: true,
  },
  {
    label: 'Follow on Instagram',
    handle: 'camiloexperience',
    href: 'https://www.instagram.com/camiloexperience/',
    Icon: Instagram,
    primary: false,
    download: false,
    showAtPrefix: true,
  },
]

/**
 * The owner's contact card: photo, name and the three ways to keep in touch.
 * The /connect page shows it alone behind a QR code; Contact shows it in a popup.
 * `heading` is the level of the name, and `headingId` lets a popup take the name as its title.
 */
export default function ConnectCard({ heading: Heading = 'h1', headingId }: { heading?: 'h1' | 'h2'; headingId?: string }) {
  return (
    <>
      <div className="mb-8 text-center">
        <Image
          src="/vcard/juan-camilo-contact.jpg"
          alt={SITE_NAME}
          width={88}
          height={88}
          priority
          className="mx-auto mb-5 h-22 w-22 rounded-full border border-line object-cover"
        />
        <p className="caption mb-2">Quick connect</p>
        <Heading id={headingId} className="font-serif text-4xl text-ink">{SITE_NAME}</Heading>
        <p className="body-muted mx-auto mt-3 max-w-xs text-sm">
          {IDENTITY}
        </p>
      </div>

      <div className="space-y-3" aria-label="Quick contact links">
        {profileLinks.map(({ label, handle, href, Icon, primary, download, showAtPrefix }) => {
          const ActionIcon = download ? ArrowDownToLine : ArrowUpRight

          return (
            <a
              key={label}
              href={href}
              target={download ? undefined : '_blank'}
              rel={download ? undefined : 'noopener noreferrer'}
              download={download ? 'juan-camilo-martinez-contact.vcf' : undefined}
              className={`group flex items-center justify-between rounded-xl border px-5 py-4 transition-colors ${
                primary
                  ? 'border-ink bg-ink text-page hover:bg-accent hover:text-accent-ink'
                  : 'border-line bg-surface text-ink hover:border-ink'
              }`}
            >
              <span className="flex min-w-0 items-center gap-4">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                    primary ? 'bg-page/15' : 'bg-surface-2'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block text-base font-semibold leading-tight">{label}</span>
                  <span className={`mt-1 block truncate text-sm ${primary ? 'opacity-70' : 'text-muted'}`}>
                    {showAtPrefix ? '@' : ''}
                    {handle}
                  </span>
                </span>
              </span>
              <ActionIcon className="h-5 w-5 shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          )
        })}
      </div>

      <p className="caption mt-8 text-center text-xs">New York City · {ROLE}</p>
    </>
  )
}
