import { describe, it, expect } from 'vitest'
import {
  recommendNext,
  explainRecommendation,
  ROLE_PRIORITIES,
  type RecommendModule,
} from '../recommend-next'
import type { ModuleStatus } from '@/types'

// A subset of the real curriculum prereq graph — enough to exercise edges.
const modules: RecommendModule[] = [
  { number: 1, prerequisites: [] },
  { number: 2, prerequisites: [1] },
  { number: 3, prerequisites: [1] },
  { number: 4, prerequisites: [1] },
  { number: 5, prerequisites: [1, 4] },
  { number: 6, prerequisites: [2, 5] },
  { number: 7, prerequisites: [2] },
  { number: 8, prerequisites: [2, 6] },
  { number: 9, prerequisites: [3, 5, 6] },
  { number: 16, prerequisites: [5, 6, 9, 14] },
]

function status(entries: Array<[number, ModuleStatus]>): Map<number, ModuleStatus> {
  return new Map(entries)
}

describe('recommendNext', () => {
  it('returns module 1 when nothing is completed', () => {
    const out = recommendNext({
      modules,
      statusByNumber: status([]),
      roleTrack: null,
    })
    expect(out[0]).toBe(1)
  })

  it('skips completed modules and gates by prerequisites', () => {
    const out = recommendNext({
      modules,
      statusByNumber: status([
        [1, 'completed'],
        [2, 'completed'],
      ]),
      roleTrack: null,
    })
    // Eligible: 3, 4, 7 (all need 1 or 2 which are done)
    // 5 needs 1+4 → 4 still pending, not eligible.
    expect(out).toEqual([3, 4, 7])
  })

  it('orders by ROLE_PRIORITIES first when a role is set', () => {
    // Complete 1, 2, 3, 4, 5, 6 — making 7, 8, 9 all eligible.
    const out = recommendNext({
      modules,
      statusByNumber: status([
        [1, 'completed'],
        [2, 'completed'],
        [3, 'completed'],
        [4, 'completed'],
        [5, 'completed'],
        [6, 'completed'],
      ]),
      roleTrack: 'pm',
    })
    // PM priority list: [8, 7, 9, ...]
    expect(out).toEqual([8, 7, 9])
  })

  it('flips winner when role changes', () => {
    const statusMap = status([
      [1, 'completed'],
      [2, 'completed'],
      [3, 'completed'],
      [4, 'completed'],
      [5, 'completed'],
      [6, 'completed'],
    ])
    const ba = recommendNext({ modules, statusByNumber: statusMap, roleTrack: 'ba' })
    expect(ba[0]).toBe(7) // BA priority starts with 7
    const bi = recommendNext({ modules, statusByNumber: statusMap, roleTrack: 'bi' })
    expect(bi[0]).toBe(9) // BI priority starts with 9
  })

  it('returns an empty list when everything is completed', () => {
    const out = recommendNext({
      modules,
      statusByNumber: status(modules.map((m) => [m.number, 'completed'])),
      roleTrack: 'pm',
    })
    expect(out).toEqual([])
  })

  it('returns an empty list when prereqs block all uncompleted modules', () => {
    // Only module 16 is uncompleted but its prereqs aren't met.
    const completedExcept16: Array<[number, ModuleStatus]> = modules
      .filter((m) => m.number !== 16 && m.number !== 14)
      .map((m) => [m.number, 'completed'])
    const out = recommendNext({
      modules,
      statusByNumber: status(completedExcept16),
      roleTrack: 'pm',
    })
    // 14 doesn't exist in our small graph (only 10 modules), so 16 is the lone
    // uncompleted module — and its prereqs include 14, which isn't completed.
    expect(out).toEqual([])
  })

  it('respects the limit parameter', () => {
    const out = recommendNext({
      modules,
      statusByNumber: status([
        [1, 'completed'],
        [2, 'completed'],
      ]),
      roleTrack: null,
      limit: 1,
    })
    expect(out.length).toBe(1)
  })

  it('accepts a plain object as statusByNumber', () => {
    const out = recommendNext({
      modules,
      statusByNumber: { 1: 'completed' },
      roleTrack: null,
    })
    expect(out).toContain(2)
    expect(out).toContain(3)
  })
})

describe('explainRecommendation', () => {
  it('mentions "Top priority" for rank-0 entries', () => {
    const topPm = ROLE_PRIORITIES.pm[0]
    expect(explainRecommendation(topPm, 'pm')).toMatch(/[Tt]op priority/)
  })
  it('mentions the rank number for other priority entries', () => {
    const secondPm = ROLE_PRIORITIES.pm[1]
    expect(explainRecommendation(secondPm, 'pm')).toMatch(/Priority 2/)
  })
  it('falls back when role is null', () => {
    expect(explainRecommendation(7, null)).toMatch(/natural sequence/)
  })
})
