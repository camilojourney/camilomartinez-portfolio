import { describe, expect, it } from 'vitest'
import { GET as baseMap } from '../base-map/route'
import { GET as coveredStreets } from '../covered-streets/route'
import { GET as stats } from '../stats/route'

const CACHE = 'public, s-maxage=3600, stale-while-revalidate=86400'

describe('the three Astoria data routes serve the final files of the experiment', () => {
  it('serves every street of the neighborhood', async () => {
    const response = await baseMap()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(CACHE)
    const body = await response.json()
    expect(body.type).toBe('FeatureCollection')
    expect(body.features).toHaveLength(2104)
  })

  it('serves the covered streets', async () => {
    const response = await coveredStreets()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(CACHE)
    const body = await response.json()
    expect(body.type).toBe('FeatureCollection')
    expect(body.features).toHaveLength(686)
  })

  it('serves the final numbers and the eight runs', async () => {
    const response = await stats()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(CACHE)
    const body = await response.json()
    expect(body.runs).toHaveLength(8)
  })
})
