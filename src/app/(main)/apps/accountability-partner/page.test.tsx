import { afterEach, expect, it, vi } from 'vitest';
import AccountabilityPartnerPage from './page';

// Synthetic only. No connection string or real health records are used in this test.
const { sql } = vi.hoisted(() => ({ sql: vi.fn() }));
vi.mock('@vercel/postgres', () => ({ sql }));

afterEach(() => vi.restoreAllMocks());

it('does not log weekly habit records or their dates when rendering the dashboard', async () => {
    const week = '2099-01-05';
    sql.mockResolvedValue({ rows: [{ week_start_date: week, week_end_date: '2099-01-11' }] });
    const calls = (['log', 'info', 'warn', 'error'] as const).map(method =>
        vi.spyOn(console, method).mockImplementation(() => {}));

    await AccountabilityPartnerPage();
    expect(sql).toHaveBeenCalled();
    expect(JSON.stringify(calls.flatMap(spy => spy.mock.calls))).not.toContain(week);
});
