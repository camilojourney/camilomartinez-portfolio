/**
 * Shape of the written study findings shown beside the private charts. The words themselves are private:
 * the server reads them from a setting and they reach these components only when the private-data switch is on.
 */

/** A sentence whose opening words are set in bold. */
export interface Finding {
    lead: string;
    rest: string;
}

export interface StudyFindings {
    bands: {
        takeaway: Finding;
        /** The headline correlation, its interval, the shuffle test, and the HRV line. */
        stats: [headline: string, interval: string, test: string, hrv: string];
        caveat: string;
    };
    hardDays: {
        finding: Finding;
        conclusion: string;
        methods: string;
    };
    outcomes: {
        rows: Array<Finding & { topic: string }>;
        bottomLine: string;
    };
}
