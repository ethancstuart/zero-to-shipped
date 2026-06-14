import type { DayBucket } from '@/lib/intelligence/observatory'
import { maxBy } from '@/lib/intelligence/observatory'

interface ObservatoryTimelineProps {
  title: string
  subtitle: string
  daily: DayBucket[]
  variant: 'quality' | 'cost'
}

const BAR_W = 8
const BAR_GAP = 4
const TOTAL_W = 30 * (BAR_W + BAR_GAP)

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export function ObservatoryTimeline({ title, subtitle, daily, variant }: ObservatoryTimelineProps) {
  const max =
    variant === 'cost'
      ? Math.max(1, maxBy(daily, (b) => b.costCents))
      : Math.max(1, maxBy(daily, (b) => b.completed + b.failed))

  return (
    <div className="rounded-xl border border-[hsl(var(--border-base))] bg-[hsl(var(--bg-subtle))] p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[hsl(var(--fg))]">{title}</h3>
          <p className="font-mono-data text-[10px] tracking-wider uppercase text-[hsl(var(--fg-faint))]">
            {subtitle}
          </p>
        </div>
        <div className="font-mono-data text-[10px] tracking-wider uppercase text-[hsl(var(--fg-faint))]">
          last 30d
        </div>
      </div>
      <svg
        viewBox={`0 0 ${TOTAL_W} 80`}
        role="img"
        aria-label={`${title} over the last 30 days`}
        className="h-20 w-full"
        preserveAspectRatio="none"
      >
        {daily.map((bucket, i) => {
          const x = i * (BAR_W + BAR_GAP)
          if (variant === 'cost') {
            const h = Math.max(2, (bucket.costCents / max) * 76)
            return (
              <rect
                key={bucket.date}
                x={x}
                y={80 - h}
                width={BAR_W}
                height={h}
                rx={1.5}
                className="fill-[hsl(var(--pillar-system))]"
              >
                <title>
                  {formatShortDate(bucket.date)}: ${(bucket.costCents / 100).toFixed(2)}
                </title>
              </rect>
            )
          }
          const total = bucket.completed + bucket.failed
          const completedH = total === 0 ? 0 : (bucket.completed / max) * 76
          const failedH = total === 0 ? 0 : (bucket.failed / max) * 76
          return (
            <g key={bucket.date}>
              {failedH > 0 && (
                <rect
                  x={x}
                  y={80 - failedH}
                  width={BAR_W}
                  height={failedH}
                  rx={1.5}
                  className="fill-red-500/70"
                >
                  <title>
                    {formatShortDate(bucket.date)}: {bucket.failed} failed
                  </title>
                </rect>
              )}
              {completedH > 0 && (
                <rect
                  x={x}
                  y={80 - failedH - completedH}
                  width={BAR_W}
                  height={completedH}
                  rx={1.5}
                  className="fill-emerald-500/80"
                >
                  <title>
                    {formatShortDate(bucket.date)}: {bucket.completed} completed
                  </title>
                </rect>
              )}
              {total === 0 && (
                <rect
                  x={x}
                  y={78}
                  width={BAR_W}
                  height={2}
                  rx={1}
                  className="fill-[hsl(var(--border-base))]"
                />
              )}
            </g>
          )
        })}
      </svg>
      <div className="mt-3 flex items-center justify-between text-[10px] text-[hsl(var(--fg-faint))]">
        <span>{formatShortDate(daily[0]?.date ?? '')}</span>
        <span>{formatShortDate(daily[daily.length - 1]?.date ?? '')}</span>
      </div>
    </div>
  )
}
