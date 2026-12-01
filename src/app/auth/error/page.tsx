import type { Metadata } from 'next'
import PageShell from '@/components/shared/page-shell'
import Link from 'next/link'

export const metadata: Metadata = {
    title: 'Sign-in error',
    robots: { index: false, follow: false },
}

/**
 * Where a sign-in that did not go through ends up. The sign-in refuses every account but
 * the owner's with `AccessDenied`; any other code means WHOOP or the connection failed.
 */
export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
    const refused = (await searchParams).error === 'AccessDenied'
    return (
        <PageShell currentPage="apps" maxWidth="narrow">
            <div className="rise-in max-w-lg">
                <p className="status status-danger">Sign-in stopped</p>
                <h1 className="display mt-4">{refused ? 'This sign-in is for the site owner' : 'Could not connect to WHOOP'}</h1>
                <p className="body-muted mt-6">
                    {refused
                        ? "Only Camilo's own account can connect here. Nothing from your account was saved."
                        : 'Please try again in a few minutes.'}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                    <Link href="/" className="btn-primary">
                        Back to home
                    </Link>
                    <Link href="/projects" className="btn-secondary">
                        See my work
                    </Link>
                </div>
            </div>
        </PageShell>
    )
}
