/**
 * True when a database call failed only because no connection string is configured,
 * as on a preview or a local run without credentials. Pages show their empty state for it
 * without logging an error; every other failure is a real one.
 */
export function isMissingDatabaseConfig(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
        return false;
    }

    const record = error as { code?: unknown; message?: unknown };
    return record.code === 'missing_connection_string' ||
        (typeof record.message === 'string' && record.message.includes('missing_connection_string'));
}
