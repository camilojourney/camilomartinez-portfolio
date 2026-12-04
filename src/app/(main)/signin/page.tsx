'use client';

import PageShell from '@/components/shared/page-shell';

export default function SignInPage() {
    return (
        <PageShell currentPage="apps" maxWidth="narrow">
            <div className="rise-in max-w-md">
                <p className="status">Owner only</p>
                <h1 className="display mt-4">Owner sign-in</h1>
                <p className="lede mt-6">
                    This connects my own WHOOP account so the dashboards stay up to date. It does not accept any other account.
                </p>

                <button
                    type="button"
                    onClick={async () => {
                        // Dynamically import signIn to avoid SSR localStorage errors
                        const { signIn } = await import('next-auth/react');
                        signIn('whoop', { callbackUrl: '/apps/fitness-dashboard' });
                    }}
                    className="btn-primary mt-8"
                >
                    Sign in with WHOOP
                </button>
            </div>
        </PageShell>
    );
}
