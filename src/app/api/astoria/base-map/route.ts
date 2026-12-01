import { serveExperimentFile } from '@/lib/astoria/serve';

/** Every street of the neighborhood in the Astoria Conquest experiment. */
export async function GET() {
    return serveExperimentFile('streets', 'base map');
}
