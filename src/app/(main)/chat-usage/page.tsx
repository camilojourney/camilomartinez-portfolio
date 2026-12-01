import type { Metadata } from 'next'
import { headers } from 'next/headers'

import PageShell from '@/components/shared/page-shell'
import { chatDatabase, readUsage, type BudgetAlert, type WeekUsage } from '@/lib/chat/accounting'
import { WARNING_PERCENT, WEEKLY_BUDGET_MICRO_USD, windows } from '@/lib/chat/policy'
import { requireAdminAccess } from '@/lib/security/route-auth'
import { EMAIL } from '@/lib/site'

/**
 * What the site assistant has cost, for the owner only. It shows amounts, counts and alerts: the
 * ledger it reads holds no question, no answer and no visitor.
 */

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Assistant usage', robots: { index: false, follow: false } }

const usd = (microUsd: number) => `$${(microUsd / 1_000_000).toFixed(4)}`
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const minute = (iso: string) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`

function Shell({ children }: { children: React.ReactNode }) {
    return (
        <PageShell maxWidth="narrow">
            <header className="rise-in border-b border-line pb-8 md:pb-10">
                <h1 className="display">Assistant usage</h1>
                <p className="caption mt-4">Only you can open this page.</p>
            </header>
            {children}
        </PageShell>
    )
}

const Notice = ({ children }: { children: React.ReactNode }) => (
    <Shell>
        <p className="body-muted pt-8 md:pt-10">{children}</p>
    </Shell>
)

function ThisWeek({ week }: { week: WeekUsage }) {
    const committed = week.spentMicroUsd + week.reservedMicroUsd
    return (
        <section className="pt-8 md:pt-10" aria-labelledby="week-heading">
            <h2 id="week-heading" className="title-lg">This week</h2>
            <p className="caption mt-2">
                The week of {day(week.weekStart)}. Weeks start on Monday at 00:00 UTC and nothing carries over.
            </p>
            <dl className="facts mt-6 tabular-nums">
                <dt>Spent</dt>
                <dd>{usd(week.spentMicroUsd)}</dd>
                <dt>Set aside</dt>
                <dd>
                    {usd(week.reservedMicroUsd)}
                    <span className="block text-sm text-muted">
                        The full possible cost of {week.unsettled} {week.unsettled === 1 ? 'answer' : 'answers'} still
                        running or that never reported what they cost. It stays counted until the week ends.
                    </span>
                </dd>
                <dt>Left</dt>
                <dd>{usd(Math.max(0, WEEKLY_BUDGET_MICRO_USD - committed))} of {usd(WEEKLY_BUDGET_MICRO_USD)}</dd>
                <dt>Answers</dt>
                <dd>{week.calls}</dd>
            </dl>
        </section>
    )
}

function EarlierWeeks({ weeks }: { weeks: WeekUsage[] }) {
    if (!weeks.length) return null
    return (
        <section className="mt-12 border-t border-line pt-8 md:mt-16 md:pt-10" aria-labelledby="earlier-heading">
            <h2 id="earlier-heading" className="title-lg">Earlier weeks</h2>
            <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-[0.9375rem] tabular-nums">
                    <thead className="text-muted">
                        <tr>
                            <th scope="col" className="py-3 pr-6 font-normal">Week of</th>
                            <th scope="col" className="py-3 pr-6 font-normal">Spent</th>
                            <th scope="col" className="py-3 pr-6 font-normal">Set aside</th>
                            <th scope="col" className="py-3 pr-6 font-normal">Answers</th>
                            <th scope="col" className="py-3 font-normal">Cost not reported</th>
                        </tr>
                    </thead>
                    <tbody>
                        {weeks.map(week => (
                            <tr key={week.weekStart} className="border-t border-line">
                                <th scope="row" className="whitespace-nowrap py-3 pr-6 font-normal">{day(week.weekStart)}</th>
                                <td className="py-3 pr-6">{usd(week.spentMicroUsd)}</td>
                                <td className="py-3 pr-6">{usd(week.reservedMicroUsd)}</td>
                                <td className="py-3 pr-6">{week.calls}</td>
                                <td className="py-3">{week.unsettled}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    )
}

function Alerts({ alerts }: { alerts: BudgetAlert[] }) {
    return (
        <section className="mt-12 border-t border-line pt-8 md:mt-16 md:pt-10" aria-labelledby="alerts-heading">
            <h2 id="alerts-heading" className="title-lg">Alerts</h2>
            <p className="body-muted mt-3">
                An alert is raised once a week when {WARNING_PERCENT}% of the budget is committed, and once when a
                question is turned away because the budget is used up. They are meant for {EMAIL}. No mail service is
                connected yet, so they appear here and are not emailed.
            </p>
            {alerts.length ? (
                <ul className="row-list mt-6 text-[0.9375rem]">
                    {alerts.map(alert => (
                        <li key={`${alert.weekStart}-${alert.percent}`} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
                            <span>
                                {alert.percent >= 100 ? 'Budget used up: a question was turned away' : `${alert.percent}% of the budget committed`}
                                <span className="text-muted">, week of {day(alert.weekStart)}</span>
                            </span>
                            <span className="tabular-nums text-muted">{minute(alert.raisedAt)}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="caption mt-6">No alert has been raised.</p>
            )}
        </section>
    )
}

export default async function ChatUsagePage() {
    const access = await requireAdminAccess(new Request('http://localhost/chat-usage', { headers: await headers() }))
    if (access.response) return <Notice>Sign in as the site owner to see this page.</Notice>

    const database = chatDatabase()
    if (!database) return <Notice>The assistant has no ledger connected (CHAT_DATABASE_URL is not set), so it answers nobody and costs nothing.</Notice>

    let usage: Awaited<ReturnType<typeof readUsage>>
    try {
        usage = await readUsage(database)
    } catch {
        return <Notice>The ledger could not be read. While that lasts the assistant makes no model calls.</Notice>
    }

    const weekStart = windows(new Date()).week.toISOString()
    const thisWeek = usage.weeks.find(week => week.weekStart === weekStart)
        ?? { weekStart, spentMicroUsd: 0, reservedMicroUsd: 0, calls: 0, unsettled: 0 }

    return (
        <Shell>
            <ThisWeek week={thisWeek} />
            <EarlierWeeks weeks={usage.weeks.filter(week => week.weekStart !== weekStart)} />
            <Alerts alerts={usage.alerts} />
        </Shell>
    )
}
