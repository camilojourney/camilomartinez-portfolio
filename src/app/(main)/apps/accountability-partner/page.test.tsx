import { afterEach, expect, it, vi } from 'vitest';
import AccountabilityPartnerPage, { metadata } from './page';

// Synthetic only. No connection string or real health records are used in this test.
const { sql } = vi.hoisted(() => ({ sql: vi.fn() }));
vi.mock('@vercel/postgres', () => ({ sql }));

afterEach(() => { vi.restoreAllMocks(); sql.mockReset(); });

it('does not log weekly habit records or their dates when rendering the dashboard', async () => {
    const week = '2099-01-05';
    sql.mockResolvedValue({ rows: [{ week_start: week, week_end: '2099-01-11' }] });
    const calls = (['log', 'info', 'warn', 'error'] as const).map(method =>
        vi.spyOn(console, method).mockImplementation(() => {}));

    await AccountabilityPartnerPage();
    expect(sql).toHaveBeenCalled();
    expect(JSON.stringify(calls.flatMap(spy => spy.mock.calls))).not.toContain(week);
});

it('reads the weekly habits from the database once per render', async () => {
    sql.mockResolvedValue({ rows: [] });
    await AccountabilityPartnerPage();
    expect(sql).toHaveBeenCalledTimes(1);
});

it('renders the empty board without logging when the database is not configured', async () => {
    sql.mockRejectedValue(Object.assign(new Error('missing_connection_string'), { code: 'missing_connection_string' }));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(AccountabilityPartnerPage()).resolves.toBeTruthy();
    expect(error).not.toHaveBeenCalled();
});

it('names the browser tab after the page, with the site name', () => {
    expect(metadata.title).toEqual({ absolute: 'Accountability Partner | Camilo Martinez' });
});
