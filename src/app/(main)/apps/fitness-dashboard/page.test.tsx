import { afterEach, expect, it, vi } from 'vitest';
import Page from './page';
import { cleanMorningHistory } from './morning-history';

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('@/lib/db/db', () => ({ sql: query }));
afterEach(() => { vi.unstubAllEnvs(); query.mockReset(); });

function source() {
    const days = Array.from({ length: 35 }, (_, i) => new Date(Date.UTC(2025,0,6+i)).toISOString().slice(0,10));
    query.mockImplementation(async (template: TemplateStringsArray) => {
        const statement = template.join(' ');
        if (statement.includes('hrv_rmssd_ms')) {
            return {rows: days.map((date, i) => ({
                date, strain: 4 + 2*(i%7), recovery: 75, hrv: 45 + i%7, pulse: 56, sleepScore: 70 + i%7,
            }))};
        }
        if (statement.includes('FROM whoop_recovery')) return {rows:days.map((_, i) => ({cycle_id:i+1,recovery_percentage:75}))};
        if (statement.includes('SELECT id, start_time, end_time, strain')) return { rows: days.map((date,i) => ({
            id:i+1, start_time:date, formatted_date:date,strain:10,
        }))};
        return {rows:[]};
    });
}

it('matches strain with the next local morning on an explicitly enabled source', async () => {
    vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA','true');
    source();
    const {props} = await Page();
    expect(props.overnightHrv.week).toHaveLength(5);
    expect(props.overnightHrv.day).toHaveLength(34);
    expect(props.overnightHrv.week[0]).toEqual({week:'2025-01-06',days:7,strainSum:70,value:48});
    expect(props.overnightHrv.day[0]).toEqual({week:'2025-01-06',days:1,strainSum:4,value:46});
    expect(props.nextMorningSleep.day[0]).toEqual({week:'2025-01-06',days:1,strainSum:4,value:71});
    expect(props).not.toHaveProperty('weekInContext');
    expect(JSON.stringify(props)).not.toMatch(/"(hrvMs|restingBpm|hrv_rmssd_ms|pulse|morningHistory)":/);
});

it('cleans whole dates and never turns missing HRV into zero', () => {
    const row = {date:'2025-01-06',strain:8,recovery:67,hrv:45,pulse:58};
    const clean = cleanMorningHistory([
        row, {...row,strain:12,hrv:55}, {...row,date:'2025-01-07',strain:0},
        {...row,date:'2025-01-08',recovery:5}, {...row,date:'2025-01-09',recovery:0},
        {...row,date:'2025-01-10',hrv:null,pulse:56}, {...row,date:'2025-01-11',hrv:60,pulse:null},
    ]);
    expect(clean.overnightHrv.day).toEqual([
        {week:'2025-01-06',days:1,strainSum:10,value:45},
        {week:'2025-01-10',days:1,strainSum:8,value:60},
    ]);
    expect(clean.readings.map(day => day.hrvMs)).toEqual([50,undefined,60]);
    expect(clean.readings.map(day => day.restingBpm)).toEqual([58,56,undefined]);
});

it('never reads the sensitive series when the dashboard data switch is off', async () => {
    vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA','false');
    source();
    const {props} = await Page();
    expect(query.mock.calls.some(([template]) => template.join(' ').includes('hrv_rmssd_ms'))).toBe(false);
    expect(props).not.toHaveProperty('weekInContext');
    expect(props.overnightHrv).toEqual({day:[], week:[]});
    expect(props.nextMorningSleep).toEqual({day:[], week:[]});
});


it('never bridges a missing wake date or uses a morning with excluded recovery', () => {
    const row = {date:'2025-01-06',strain:8,recovery:67,hrv:45,pulse:58,sleepScore:80};
    const clean = cleanMorningHistory([
        row, {...row,date:'2025-01-08'}, {...row,date:'2025-01-09',recovery:5},
        {...row,date:'2025-01-10'}, {...row,date:'2025-01-11',sleepScore:null},
    ]);
    expect(clean.overnightHrv.day).toEqual([{week:'2025-01-10',days:1,strainSum:8,value:45}]);
    expect(clean.nextMorningSleep.day).toEqual([]);
});
