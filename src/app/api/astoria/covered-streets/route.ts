import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Serves the covered streets of the Astoria Conquest experiment.
 *
 * The experiment ended in December 2025, so the file is final and nothing updates it.
 * The Astoria page reads the same file when the site is built and does not call this route.
 * The route stays because the owner's route review of 2026-11-30 marked it to keep.
 */
export async function GET() {
    try {
        const filePath = path.join(
            process.cwd(),
            'public',
            'data',
            'astoria-conquest',
            'astoria-covered-streets.geojson'
        );

        const fileContent = await fs.readFile(filePath, 'utf-8');
        const geoJsonData = JSON.parse(fileContent);

        return NextResponse.json(geoJsonData, {
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
            },
        });
    } catch (error) {
        console.error('Error loading covered streets:', error);
        return NextResponse.json(
            { error: 'Failed to load covered streets data' },
            { status: 500 }
        );
    }
}
