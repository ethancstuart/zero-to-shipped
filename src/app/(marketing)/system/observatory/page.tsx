import { createClient } from '@/lib/supabase/server'
import { FALLBACK_QUERY_TIMEOUT_MS } from '@/lib/launch-fallbacks'
import { withTimeout } from '@/lib/promise-timeout'
import { PipelineRunCard } from '@/components/observatory/pipeline-run-card'
import { ObservatoryStats } from '@/components/observatory/observatory-stats'
import { ObservatoryTimeline } from '@/components/observatory/observatory-timeline'
import { RecentTranscripts } from '@/components/observatory/recent-transcripts'
import {
  aggregateObservatory,
  type ObservatoryRun,
} from '@/lib/intelligence/observatory'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Agent Observatory',
  description:
    'Watch real AI agents work in production. Live pipeline monitoring, spend, and quality.',
}

export const revalidate = 60

const WINDOW_DAYS = 30

function windowStartIso(): string {
  return new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString()
}

export default async function ObservatoryPage() {
  const supabase = await createClient()
  const windowStart = windowStartIso()

  const [{ data: runs }, { data: windowRuns }, { data: recentSteps }] =
    await withTimeout(Promise.all([
      supabase
        .from('pipeline_runs')
        .select('*, pipeline_steps (*)')
        .order('started_at', { ascending: false })
        .limit(20),
      supabase
        .from('pipeline_runs')
        .select('status, total_tokens, total_cost_cents, started_at')
        .gte('started_at', windowStart)
        .order('started_at', { ascending: false }),
      supabase
        .from('pipeline_steps')
        .select('id, agent_role, output_summary, completed_at, run_id')
        .eq('status', 'completed')
        .not('output_summary', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(5),
    ]), FALLBACK_QUERY_TIMEOUT_MS, 'observatory dashboard').catch(() => [
      { data: [] },
      { data: [] },
      { data: [] },
    ])

  const summary = aggregateObservatory(
    (windowRuns ?? []) as ObservatoryRun[],
    { windowDays: WINDOW_DAYS },
  )

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="mb-12">
        <span className="font-mono-data text-[10px] tracking-wider uppercase text-[hsl(var(--pillar-system))]">
          System / Observatory
        </span>
        <h1 className="mt-3 mb-4 text-4xl font-bold tracking-tight text-[hsl(var(--fg))]">
          Watch the sausage being made
        </h1>
        <p className="max-w-2xl text-lg text-[hsl(var(--fg-secondary))]">
          Every Pulse brief on this site is written by an agent pipeline:
          Watcher → Analyst → Writer → Fact-checker → Publisher. The runs,
          the cost, and the handoffs are all public.
        </p>
      </div>

      <section className="mb-12">
        <ObservatoryStats summary={summary} />
      </section>

      <section className="mb-12 grid gap-4 lg:grid-cols-2">
        <ObservatoryTimeline
          title="Pipeline quality"
          subtitle="Completed vs failed runs per day"
          daily={summary.daily}
          variant="quality"
        />
        <ObservatoryTimeline
          title="Pipeline spend"
          subtitle="API + token cost per day"
          daily={summary.daily}
          variant="cost"
        />
      </section>

      <section className="mb-12">
        <h2 className="mb-4 text-lg font-semibold text-[hsl(var(--fg))]">
          Recent agent transcripts
        </h2>
        <RecentTranscripts steps={recentSteps ?? []} />
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-[hsl(var(--fg))]">
          Recent runs
        </h2>
        <div className="space-y-4">
          {runs?.map((run) => (
            <PipelineRunCard key={run.id} run={run} />
          ))}
          {(!runs || runs.length === 0) && (
            <div className="rounded-xl border border-dashed border-[hsl(var(--border-base))] p-12 text-center text-[hsl(var(--fg-faint))]">
              No pipeline runs yet. The first run will appear when a tool ships
              a major release.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
