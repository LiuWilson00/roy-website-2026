import { describe, expect, it } from 'vitest'
import { PLANETS } from '../content'
import { bodies, POSTER_FRAME } from './index'

describe('assets3d registry (MW-30)', () => {
  it('every works planet has a body component and a poster frame', () => {
    for (const p of PLANETS) {
      expect(bodies[p.body], p.body).toBeDefined()
      expect(POSTER_FRAME[p.body], p.body).toBeGreaterThan(1)
    }
  })
  it('registers the Window Seat planet', () => {
    expect(bodies['planet-window-seat']).toBeDefined()
  })
})
