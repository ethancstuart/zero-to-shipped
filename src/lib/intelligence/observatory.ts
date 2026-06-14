/**
 * Observatory aggregator.
 *
 * Pure functions that turn raw pipeline_runs rows into the stats and
 * 30-day timeseries shown on /system/observatory. No I/O — the page is
 * responsible for fetching from Supabase and handing the rows here.
 */

export type RunStatus = 'running' | 'completed' | 'failed' | 'needs_review'

export interface ObservatoryRun {
  status: RunStatus
  total_tokens: number
  total_cost_cents: number
  started_at: string
}

export interface DayBucket {
  /** YYYY-MM-DD (UTC). */
  date: string
  completed: number
  failed: number
  costCents: number
  tokens: number
}

export interface ObservatorySummary {
  totalRuns: number
  totalCostCents: number
  totalTokens: number
  completionRatePct: number
  windowDays: number
  daily: DayBucket[]
}

function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function emptyBucket(date: string): DayBucket {
  return { date, completed: 0, failed: 0, costCents: 0, tokens: 0 }
}

/**
 * Aggregate a window of pipeline runs into per-day buckets and totals.
 *
 * `windowDays` defaults to 30. `endingAt` lets callers pass a fixed reference
 * time (mostly for deterministic tests); otherwise "now" is used.
 *
 * Runs outside the window are silently dropped — pass a pre-filtered set if
 * you want strict counts.
 */
export function aggregateObservatory(
  runs: ObservatoryRun[],
  options: { windowDays?: number; endingAt?: Date } = {},
): ObservatorySummary {
  const windowDays = options.windowDays ?? 30
  const endingAt = options.endingAt ?? new Date()
  const endIso = isoDay(endingAt)

  // Pre-seed buckets for the full window so chart rendering is dense.
  const buckets = new Map<string, DayBucket>()
  for (let i = windowDays - 1; i >= 0; i--) {
    const d = new Date(endingAt)
    d.setUTCDate(d.getUTCDate() - i)
    const key = isoDay(d)
    buckets.set(key, emptyBucket(key))
  }

  let totalRuns = 0
  let totalCostCents = 0
  let totalTokens = 0
  let completedRuns = 0
  let countedTerminalRuns = 0

  for (const run of runs) {
    if (!run.started_at) continue
    const day = run.started_at.slice(0, 10)
    if (day > endIso) continue
    const bucket = buckets.get(day)
    if (!bucket) continue

    totalRuns += 1
    totalCostCents += run.total_cost_cents || 0
    totalTokens += run.total_tokens || 0
    bucket.costCents += run.total_cost_cents || 0
    bucket.tokens += run.total_tokens || 0

    if (run.status === 'completed') {
      bucket.completed += 1
      completedRuns += 1
      countedTerminalRuns += 1
    } else if (run.status === 'failed' || run.status === 'needs_review') {
      bucket.failed += 1
      countedTerminalRuns += 1
    }
  }

  const completionRatePct =
    countedTerminalRuns === 0
      ? 0
      : Math.round((completedRuns / countedTerminalRuns) * 100)

  return {
    totalRuns,
    totalCostCents,
    totalTokens,
    completionRatePct,
    windowDays,
    daily: Array.from(buckets.values()),
  }
}

export function maxBy<T>(items: T[], pick: (t: T) => number): number {
  let max = 0
  for (const item of items) {
    const v = pick(item)
    if (v > max) max = v
  }
  return max
}
