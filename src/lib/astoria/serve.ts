import { NextResponse } from 'next/server'
import { readExperimentFile, type ExperimentFile } from './experiment'

/**
 * Answers a request for one of the final files of the Astoria Conquest experiment.
 *
 * The experiment ended in December 2025, so the files are final and nothing updates them.
 * The Astoria page reads the same files when the site is built and does not call these routes.
 * The routes stay because the owner's route review of 2026-11-30 marked them to keep.
 */
export function serveExperimentFile(file: ExperimentFile, what: string): NextResponse {
  try {
    return NextResponse.json(readExperimentFile(file), {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    })
  } catch (error) {
    console.error(`Error loading ${what}:`, error)
    return NextResponse.json({ error: `Failed to load ${what} data` }, { status: 500 })
  }
}
