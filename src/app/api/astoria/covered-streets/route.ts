import { serveExperimentFile } from '@/lib/astoria/serve';

/** The streets the eight runs of the Astoria Conquest experiment covered. */
export async function GET() {
    return serveExperimentFile('covered', 'covered streets');
}
