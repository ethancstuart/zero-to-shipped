interface TranscriptStep {
  id: string
  agent_role: string
  output_summary: string | null
  completed_at: string | null
  run_id: string
}

interface RecentTranscriptsProps {
  steps: TranscriptStep[]
}

const AGENT_LABEL: Record<string, string> = {
  watcher: 'Watcher',
  analyst: 'Analyst',
  writer: 'Writer',
  fact_checker: 'Fact-checker',
  publisher: 'Publisher',
}

const AGENT_TINT: Record<string, string> = {
  watcher: 'border-blue-500/30 text-blue-300',
  analyst: 'border-purple-500/30 text-purple-300',
  writer: 'border-amber-500/30 text-amber-300',
  fact_checker: 'border-pink-500/30 text-pink-300',
  publisher: 'border-emerald-500/30 text-emerald-300',
}

function relativeTime(iso: string | null): string {
  if (!iso) return '—'
  const then = new Date(iso).getTime()
  const now = Date.now()
  const sec = Math.max(0, Math.floor((now - then) / 1000))
  if (sec < 60) return `${sec}s ago`
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  return `${day}d ago`
}

export function RecentTranscripts({ steps }: RecentTranscriptsProps) {
  if (steps.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[hsl(var(--border-base))] p-8 text-center text-sm text-[hsl(var(--fg-faint))]">
        No agent transcripts yet. The first one lands when the pipeline runs.
      </div>
    )
  }
  return (
    <ul className="space-y-3">
      {steps.map((step) => {
        const label = AGENT_LABEL[step.agent_role] ?? step.agent_role
        const tint = AGENT_TINT[step.agent_role] ?? 'border-[hsl(var(--border-base))] text-[hsl(var(--fg-muted))]'
        return (
          <li
            key={step.id}
            className="rounded-xl border border-[hsl(var(--border-base))] bg-[hsl(var(--bg-subtle))] p-4"
          >
            <div className="mb-2 flex items-center justify-between">
              <span
                className={`rounded-full border px-2 py-0.5 font-mono-data text-[10px] tracking-wider uppercase ${tint}`}
              >
                {label}
              </span>
              <span className="font-mono-data text-[10px] tracking-wider uppercase text-[hsl(var(--fg-faint))]">
                {relativeTime(step.completed_at)}
              </span>
            </div>
            <p className="text-sm text-[hsl(var(--fg-secondary))]">
              {step.output_summary ?? '—'}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
