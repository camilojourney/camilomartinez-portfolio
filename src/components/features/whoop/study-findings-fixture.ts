import type { StudyFindings } from './study-findings';

/** Made-up findings for the tests and the chart fixtures. The real ones are private and are never kept in this repository. */
export const sampleStudyFindings: StudyFindings = {
    bands: {
        takeaway: { lead: 'Sample recovery holds up to strain 12', rest: ' and falls after it (a made-up figure, p = 0.5).' },
        stats: [
            'Sample daily recovery (n = 140): Pearson r = -1.00',
            '[-1.00, -1.00]',
            'sample shuffle p = 0.5',
            'Sample daily HRV (n = 140): r = -0.50',
        ],
        caveat: 'Sample band averages, written for the tests only.',
    },
    hardDays: {
        finding: { lead: 'A sample second hard day went with lower HRV', rest: ' than an easy second day (a made-up figure).' },
        conclusion: 'In this sample, rest after a hard day goes with a better next morning.',
        methods: 'Sample methods: 2 hard-hard and 1 hard-easy sequences.',
    },
    outcomes: {
        rows: [
            { topic: 'Recovery', lead: 'Sample recovery falls with strain.', rest: ' Each point of strain takes 2.5 points off the next morning in this sample.' },
            { topic: 'HRV', lead: 'Sample HRV follows loosely.', rest: ' It drops about a millisecond for each point of strain.' },
            { topic: 'Sleep', lead: 'Sample sleep ignores strain.', rest: ' The score only repeats by weekday.' },
            { topic: 'Bedtime', lead: 'Sample bedtime is not measured.', rest: ' This row only checks the layout.' },
        ],
        bottomLine: 'In this sample only recovery and HRV answer to strain.',
    },
};
