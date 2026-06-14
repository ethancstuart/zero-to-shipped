import { describe, it, expect } from 'vitest'
import { aggregateObservatory, maxBy, type ObservatoryRun } from '../observatory'

const endingAt = new Date('2026-06-14T00:00:00Z')

function runOn(day: string, partial: Partial<ObservatoryRun> = {}): ObservatoryRun {
  return {
    status: 'completed',
    total_tokens: 0,
    total_cost_cents: 0,
    started_at: `${day}T12:00:00Z`,
    ...partial,
  }
}

describe('aggregateObservatory', () => {
  it('returns an empty 30-day window with zero totals when no runs', () => {
    const out = aggregateObservatory([], { endingAt })
    expect(out.totalRuns).toBe(0)
    expect(out.totalCostCents).toBe(0)
    expect(out.totalTokens).toBe(0)
    expect(out.completionRatePct).toBe(0)
    expect(out.daily.length).toBe(30)
    expect(out.daily[0].date).toBe('2026-05-16')
    expect(out.daily[29].date).toBe('2026-06-14')
  })

  it('sums totals across the window', () => {
    const runs = [
      runOn('2026-06-10', { total_cost_cents: 100, total_tokens: 1000 }),
      runOn('2026-06-12', { total_cost_cents: 250, total_tokens: 2500 }),
      runOn('2026-06-13', { total_cost_cents: 50, total_tokens: 500, status: 'failed' }),
    ]
    const out = aggregateObservatory(runs, { endingAt })
    expect(out.totalRuns).toBe(3)
    expect(out.totalCostCents).toBe(400)
    expect(out.totalTokens).toBe(4000)
  })

  it('computes completion rate ignoring still-running runs', () => {
    const runs = [
      runOn('2026-06-10', { status: 'completed' }),
      runOn('2026-06-10', { status: 'completed' }),
      runOn('2026-06-11', { status: 'failed' }),
      runOn('2026-06-12', { status: 'running' }),
    ]
    const out = aggregateObservatory(runs, { endingAt })
    expect(out.completionRatePct).toBe(67)
  })

  it('places runs in the correct daily bucket and tracks pass/fail counts', () => {
    const runs = [
      runOn('2026-06-13', { status: 'completed', total_cost_cents: 100 }),
      runOn('2026-06-13', { status: 'failed', total_cost_cents: 50 }),
    ]
    const out = aggregateObservatory(runs, { endingAt })
    const bucket = out.daily.find((b) => b.date === '2026-06-13')!
    expect(bucket.completed).toBe(1)
    expect(bucket.failed).toBe(1)
    expect(bucket.costCents).toBe(150)
  })

  it('drops runs older than the window or in the future', () => {
    const runs = [
      runOn('2026-05-15', { total_cost_cents: 999 }), // 1 day too old
      runOn('2026-06-20', { total_cost_cents: 999 }), // future
      runOn('2026-06-10', { total_cost_cents: 10 }),
    ]
    const out = aggregateObservatory(runs, { endingAt })
    expect(out.totalRuns).toBe(1)
    expect(out.totalCostCents).toBe(10)
  })

  it('handles a 7-day window', () => {
    const runs = [
      runOn('2026-06-08', { total_cost_cents: 100 }),
      runOn('2026-06-13', { total_cost_cents: 200 }),
    ]
    const out = aggregateObservatory(runs, { endingAt, windowDays: 7 })
    expect(out.daily.length).toBe(7)
    expect(out.totalRuns).toBe(2)
  })

  it('treats needs_review the same as a failure for completion rate', () => {
    const runs = [
      runOn('2026-06-13', { status: 'completed' }),
      runOn('2026-06-13', { status: 'needs_review' }),
    ]
    const out = aggregateObservatory(runs, { endingAt })
    expect(out.completionRatePct).toBe(50)
  })
})

describe('maxBy', () => {
  it('returns 0 for empty input', () => {
    expect(maxBy<number>([], (n) => n)).toBe(0)
  })
  it('returns the largest picked value', () => {
    expect(maxBy([1, 5, 3], (n) => n)).toBe(5)
  })
})
