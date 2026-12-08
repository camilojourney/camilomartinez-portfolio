-- The site assistant's ledger, the weekly figures it may read, and the role that limits it.
-- Applied by migration 0020_public_chat, and by the assistant's database tests, so both run the
-- same statements. Never edit this file after it has been applied to a live database: write a
-- new migration instead.

-- 1. The ledger. It holds amounts, counts and times: no question, answer, address or health value.

CREATE TABLE chat_budget_weeks (
    week_start TIMESTAMPTZ PRIMARY KEY,
    spent_micro_usd BIGINT NOT NULL DEFAULT 0 CHECK (spent_micro_usd >= 0),
    reserved_micro_usd BIGINT NOT NULL DEFAULT 0 CHECK (reserved_micro_usd >= 0),
    -- The weekly cap of 2 US dollars, in millionths of a dollar. The site checks it before every
    -- call (WEEKLY_BUDGET_MICRO_USD in src/lib/chat/policy.ts); this refuses any write that
    -- would break it, whatever the site does. Change both together.
    CONSTRAINT chat_weekly_cap CHECK (spent_micro_usd + reserved_micro_usd <= 2000000)
);

CREATE TABLE chat_reservations (
    id UUID PRIMARY KEY,
    week_start TIMESTAMPTZ NOT NULL REFERENCES chat_budget_weeks (week_start),
    model TEXT NOT NULL,
    reserved_micro_usd BIGINT NOT NULL CHECK (reserved_micro_usd > 0),
    -- NULL until the provider reports what the answer used. It can never exceed what was set aside.
    actual_micro_usd BIGINT CHECK (actual_micro_usd BETWEEN 0 AND reserved_micro_usd),
    prompt_tokens INTEGER,
    completion_tokens INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    settled_at TIMESTAMPTZ
);
CREATE INDEX chat_reservations_week ON chat_reservations (week_start);

CREATE TABLE chat_quota_windows (
    -- A keyed hash of the visitor or their address, with the window it counts. Never the raw value.
    key TEXT PRIMARY KEY,
    ends_at TIMESTAMPTZ NOT NULL,
    count INTEGER NOT NULL CHECK (count > 0)
);
CREATE INDEX chat_quota_windows_ends_at ON chat_quota_windows (ends_at);

CREATE TABLE chat_budget_alerts (
    week_start TIMESTAMPTZ NOT NULL REFERENCES chat_budget_weeks (week_start),
    percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (week_start, percent)
);

-- 2. The weekly figures. Each column is one figure the fitness or habits dashboard already shows.
-- Add a column only when the owner approves the figure, and then to WEEKLY_QUERY in
-- src/lib/chat/charts.ts. The view stores nothing: it reads the existing tables each time, so a
-- new week appears and the oldest drops out with nothing deleted.

CREATE VIEW chat_public_weekly AS
WITH weeks AS (
    -- Weeks run Sunday to Saturday, as on the habits dashboard: the week in progress and the
    -- twelve before it.
    SELECT today - EXTRACT(DOW FROM today)::int - 7 * back AS week_start, back = 0 AS in_progress
    FROM (SELECT (now() AT TIME ZONE 'UTC')::date AS today) AS clock, generate_series(0, 12) AS back
),
workouts AS (
    -- The sports the fitness dashboard charts, on the day each happened where it happened.
    SELECT ((start_time AT TIME ZONE 'UTC') + timezone_offset::interval)::date AS day,
           CASE WHEN sport_name = 'weightlifting_msk' THEN 'weightlifting' ELSE sport_name END AS sport,
           EXTRACT(EPOCH FROM (end_time - start_time)) / 3600.0 AS hours
    FROM whoop_workouts
    WHERE sport_name IN ('running', 'cycling', 'boxing', 'weightlifting', 'weightlifting_msk')
      AND timezone_offset ~ '^[+-][0-9]{2}:[0-9]{2}$'
      AND end_time >= start_time
),
sport_weeks AS (
    SELECT day - EXTRACT(DOW FROM day)::int AS week_start, sport,
           count(*) AS sessions, sum(hours) AS hours, max(day) AS last_day
    FROM workouts
    GROUP BY 1, 2
),
sports AS (
    SELECT week_start, max(last_day) AS last_day,
           jsonb_agg(jsonb_build_object('sport', sport, 'sessions', sessions, 'hours', round(hours::numeric, 1))
                     ORDER BY sport) AS sports
    FROM sport_weeks
    GROUP BY 1
),
cycles AS (
    -- The readings the fitness dashboard accepts: strain on WHOOP's 0 to 21 scale, and recovery
    -- as a percentage, leaving out the 5 that the dashboard treats as no reading.
    SELECT (c.start_time AT TIME ZONE 'UTC')::date AS day,
           CASE WHEN c.strain > 0 AND c.strain <= 21 THEN c.strain END AS strain,
           CASE WHEN r.recovery_percentage > 0 AND r.recovery_percentage <= 100
                     AND r.recovery_percentage <> 5 THEN r.recovery_percentage END AS recovery
    FROM whoop_cycles c
    LEFT JOIN whoop_recovery r ON r.cycle_id = c.id
),
readings AS (
    SELECT day - EXTRACT(DOW FROM day)::int AS week_start, max(day) AS last_day,
           round(avg(strain)::numeric, 1) AS average_strain,
           round(avg(recovery)::numeric) AS average_recovery
    FROM cycles
    WHERE strain IS NOT NULL OR recovery IS NOT NULL
    GROUP BY 1
)
SELECT w.week_start,
       w.in_progress,
       h.workout_count AS training_days,
       h.meditation_count,
       s.sports,
       r.average_strain,
       r.average_recovery,
       h.avg_wake_hour AS average_wake_hour,
       h.avg_workout_hour AS average_workout_hour,
       h.avg_sleep_start_hour AS average_bedtime_hour,
       -- How far each time moved within the week, in plus or minus minutes: the figures the public
       -- Accountability Partner page already shows.
       round(h.std_wake_hour * 60)::int AS wake_spread_minutes,
       round(h.std_workout_hour * 60)::int AS workout_spread_minutes,
       round(h.std_sleep_start_hour * 60)::int AS bedtime_spread_minutes,
       GREATEST(s.last_day, r.last_day) AS observed_through
FROM weeks w
LEFT JOIN weekly_habits_summary h ON h.week_start_date = w.week_start
LEFT JOIN sports s ON s.week_start = w.week_start
LEFT JOIN readings r ON r.week_start = w.week_start
-- The site has one owner. If a second WHOOP account is ever connected, show nothing instead of
-- mixing a stranger's figures into his.
WHERE (SELECT count(*) FROM whoop_users) = 1;

-- 3. The role. It carries the only permissions the assistant's database login needs. It cannot
-- log in itself; an operator creates the login, with a password that is never written here:
--     CREATE ROLE <name> LOGIN PASSWORD '<secret>' IN ROLE portfolio_chat;

DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'portfolio_chat') THEN
        CREATE ROLE portfolio_chat NOLOGIN;
    END IF;
END
$$;

REVOKE ALL ON chat_budget_weeks, chat_reservations, chat_quota_windows, chat_budget_alerts,
    chat_public_weekly FROM PUBLIC;
-- The view is all the assistant can read of the health data: it has no grant on any other table.
GRANT SELECT ON chat_public_weekly TO portfolio_chat;
-- It can record spending but never erase it.
GRANT SELECT, INSERT, UPDATE ON chat_budget_weeks, chat_reservations TO portfolio_chat;
GRANT SELECT, INSERT ON chat_budget_alerts TO portfolio_chat;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_quota_windows TO portfolio_chat;
