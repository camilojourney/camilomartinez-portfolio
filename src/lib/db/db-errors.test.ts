import { describe, expect, it } from 'vitest';
import { isMissingDatabaseConfig } from './db-errors';

describe('a missing database connection string', () => {
    it('is recognised by its error code', () => {
        expect(isMissingDatabaseConfig({ code: 'missing_connection_string' })).toBe(true);
    });

    it('is recognised inside an error message', () => {
        expect(isMissingDatabaseConfig(new Error("VercelPostgresError - 'missing_connection_string': no POSTGRES_URL"))).toBe(true);
    });

    it('is not any other database failure', () => {
        expect(isMissingDatabaseConfig(new Error('connection refused'))).toBe(false);
        expect(isMissingDatabaseConfig({ code: 'ECONNRESET', message: 'socket hang up' })).toBe(false);
        expect(isMissingDatabaseConfig({ code: 42, message: 7 })).toBe(false);
    });

    it('is not a thrown value that is no object', () => {
        for (const thrown of [null, undefined, 'missing_connection_string', 0]) {
            expect(isMissingDatabaseConfig(thrown)).toBe(false);
        }
    });
});
