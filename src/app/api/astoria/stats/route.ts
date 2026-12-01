import { serveExperimentFile } from '@/lib/astoria/serve';

/** The final numbers and the list of runs of the Astoria Conquest experiment. */
export async function GET() {
    return serveExperimentFile('stats', 'statistics');
}
