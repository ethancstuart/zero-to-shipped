import type { ObservatorySummary } from '@/lib/intelligence/observatory'

interface ObservatoryStatsProps {
  summary: ObservatorySummary
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return n.toString()
}

function formatDollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

const STAT_CLASSES =
  'rounded-xl border border-[hsl(var(--border-base))] bg-[hsl(var(--bg-subtle))] p-5'
const LABEL_CLASSES =
  'font-mono-data text-[10px] tracking-wider uppercase text-[hsl(var(--fg-faint))]'
const VALUE_CLASSES = 'mt-2 text-3xl font-bold tracking-tight text-[hsl(var(--fg))]'
const SUB_CLASSES = 'mt-1 text-xs text-[hsl(var(--fg-muted))]'

export function ObservatoryStats({ summary }: ObservatoryStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className={STAT_CLASSES}>
        <div className={LABEL_CLASSES}>Runs · {summary.windowDays}d</div>
        <div className={VALUE_CLASSES}>{summary.totalRuns}</div>
        <div className={SUB_CLASSES}>Pipeline executions</div>
      </div>
      <div className={STAT_CLASSES}>
        <div className={LABEL_CLASSES}>Spend · {summary.windowDays}d</div>
        <div className={VALUE_CLASSES}>{formatDollars(summary.totalCostCents)}</div>
        <div className={SUB_CLASSES}>API + token costs</div>
      </div>
      <div className={STAT_CLASSES}>
        <div className={LABEL_CLASSES}>Quality · {summary.windowDays}d</div>
        <div className={VALUE_CLASSES}>{summary.completionRatePct}%</div>
        <div className={SUB_CLASSES}>Pipelines that shipped clean</div>
      </div>
      <div className={STAT_CLASSES}>
        <div className={LABEL_CLASSES}>Tokens · {summary.windowDays}d</div>
        <div className={VALUE_CLASSES}>{formatTokens(summary.totalTokens)}</div>
        <div className={SUB_CLASSES}>Across Claude + Gemini</div>
      </div>
    </div>
  )
}
