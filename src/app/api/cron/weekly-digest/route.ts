import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'
import { withCronMonitoring } from '@/lib/cron-monitor'
import { claudeBreaker } from '@/lib/circuit-breaker'
import { log } from '@/lib/logger'
import { FALLBACK_QUERY_TIMEOUT_MS } from '@/lib/launch-fallbacks'
import { withTimeout } from '@/lib/promise-timeout'
import {
  formatSupabaseError,
  isSupabaseTransientError,
} from '@/lib/supabase/errors'
import {
  composeWeeklyDigest,
  type DigestContentRef,
  type DigestRelease,
} from '@/lib/intelligence/weekly-digest'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
)

const anthropic = new Anthropic()

const FALLBACK_WRAP_UP =
  "The tools are moving fast — pay attention to what shipped, not who shipped it. I'll be back next Monday with another read."

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

type WeeklyDigestRunState = {
  slug: string
  releases: number
  newContent: number
  skipped?: string
  stage?: string
}

function normalizeSummary(summary: string | null): string | null {
  if (!summary) return null
  if (isSupabaseTransientError(summary)) {
    return 'Summary unavailable because Supabase was temporarily unreachable.'
  }
  return summary
}

function markSupabaseSkipped(
  captured: WeeklyDigestRunState,
  stage: string,
  error: unknown,
): { itemsProcessed: number; metadata: WeeklyDigestRunState } {
  const formattedError = formatSupabaseError(error)
  log('warn', 'Skipping weekly digest because Supabase is unavailable', {
    cron: 'weekly-digest',
    stage,
    error: formattedError,
  })
  captured.skipped = 'supabase_unavailable'
  captured.stage = stage
  return { itemsProcessed: 0, metadata: captured }
}

async function generateWrapUp(
  releases: DigestRelease[],
  newContent: DigestContentRef[],
  weekRange: string,
): Promise<string> {
  if (releases.length === 0 && newContent.length === 0) {
    return "A quiet week. That's almost always the calm before something big drops next."
  }

  const releaseLines = releases
    .slice(0, 12)
    .map(
      (r) =>
        `- ${r.tool.name} ${r.version} (${r.significance}): ${r.summary?.trim() || 'no summary'}`,
    )
    .join('\n')
  const contentLines = newContent
    .slice(0, 8)
    .map((c) => `- ${c.title}`)
    .join('\n')

  const prompt = `Write a 2-3 sentence "my take" wrap-up paragraph for a weekly digest of AI coding tool releases. Write in Ethan Stuart's voice: first person, direct, no hype, no emoji, no exclamation points. Short sentences. Frame what you'd reach for this week and why.

Week: ${weekRange}

Releases:
${releaseLines || '(none)'}

New briefs published:
${contentLines || '(none)'}

Output the paragraph only. No preamble, no quotes, no markdown.`

  const wrapUp = await claudeBreaker.execute<string>(
    async () => {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }],
      })
      const block = response.content.find((b) => b.type === 'text')
      const text = block && 'text' in block ? block.text.trim() : ''
      return text || FALLBACK_WRAP_UP
    },
    async () => FALLBACK_WRAP_UP,
  )

  return wrapUp
}

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const captured: WeeklyDigestRunState = {
    slug: '',
    releases: 0,
    newContent: 0,
  }

  try {
    await withCronMonitoring('weekly-digest', async () => {
      const now = new Date()
      const weekAgoDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      const weekStarting = isoDate(weekAgoDate)
      const weekEnding = isoDate(now)
      const weekAgoIso = weekAgoDate.toISOString()

      const releasesResult = await withTimeout(
        supabase
          .from('tool_releases')
          .select(
            'version, significance, summary, release_date, tool_id, tools:tool_id(name, slug)',
          )
          .gte('release_date', weekAgoIso)
          .order('release_date', { ascending: false }),
        FALLBACK_QUERY_TIMEOUT_MS,
        'weekly digest release query',
      ).catch((error: unknown) => ({ data: null, error }))

      const { data: releasesRaw, error: releaseErr } = releasesResult

      if (releaseErr) {
        if (isSupabaseTransientError(releaseErr)) {
          return markSupabaseSkipped(captured, 'fetch_releases', releaseErr)
        }
        log('error', 'Failed to fetch releases for weekly digest', {
          cron: 'weekly-digest',
          error: formatSupabaseError(releaseErr),
        })
        throw releaseErr
      }

      const releases: DigestRelease[] = (releasesRaw ?? []).map((r) => {
        const toolField = r.tools as
          | { name: string; slug: string }
          | { name: string; slug: string }[]
          | null
        const tool = Array.isArray(toolField) ? toolField[0] : toolField
        return {
          tool: {
            name: tool?.name ?? 'Unknown',
            slug: tool?.slug ?? 'unknown',
          },
          version: r.version,
          significance: r.significance ?? 'unknown',
          summary: normalizeSummary(r.summary ?? null),
          release_date: r.release_date,
        }
      })

      const contentResult = await withTimeout(
        supabase
          .from('content_index')
          .select('slug, title, published_at')
          .eq('pillar', 'pulse')
          .eq('status', 'published')
          .neq('series', 'weekly-digest')
          .gte('published_at', weekAgoIso)
          .order('published_at', { ascending: false }),
        FALLBACK_QUERY_TIMEOUT_MS,
        'weekly digest content query',
      ).catch((error: unknown) => ({ data: null, error }))

      const { data: newContentRaw, error: contentErr } = contentResult

      if (contentErr) {
        if (isSupabaseTransientError(contentErr)) {
          return markSupabaseSkipped(captured, 'fetch_content', contentErr)
        }
        log('error', 'Failed to fetch content for weekly digest', {
          cron: 'weekly-digest',
          error: formatSupabaseError(contentErr),
        })
        throw contentErr
      }

      const newContent: DigestContentRef[] = (newContentRaw ?? []).map((c) => ({
        slug: c.slug,
        title: c.title,
        published_at: c.published_at,
      }))

      const weekRange = `${weekStarting} → ${weekEnding}`
      const wrapUp = await generateWrapUp(releases, newContent, weekRange)

      const digest = composeWeeklyDigest({
        weekStarting,
        weekEnding,
        releases,
        newContent,
        wrapUp,
      })

      const upsertResult = await withTimeout(
        supabase
          .from('content_index')
          .upsert(
            {
              slug: digest.slug,
              pillar: 'pulse',
              content_type: 'brief',
              title: digest.title,
              description: digest.description,
              tools: Array.from(new Set(releases.map((r) => r.tool.slug))),
              status: 'published',
              is_premium: false,
              is_featured: false,
              published_at: `${digest.publishedAt}T00:00:00Z`,
              series: 'weekly-digest',
              body_mdx: digest.mdx,
            },
            { onConflict: 'slug' },
          ),
        FALLBACK_QUERY_TIMEOUT_MS,
        'weekly digest upsert',
      ).catch((error: unknown) => ({ error }))

      const { error: upsertErr } = upsertResult

      if (upsertErr) {
        if (isSupabaseTransientError(upsertErr)) {
          return markSupabaseSkipped(captured, 'upsert_digest', upsertErr)
        }
        log('error', 'Failed to upsert weekly digest', {
          cron: 'weekly-digest',
          slug: digest.slug,
          error: formatSupabaseError(upsertErr),
        })
        throw upsertErr
      }

      log('info', 'Weekly digest published', {
        cron: 'weekly-digest',
        slug: digest.slug,
        releases: releases.length,
        newContent: newContent.length,
      })

      captured.slug = digest.slug
      captured.releases = releases.length
      captured.newContent = newContent.length

      return { itemsProcessed: 1, metadata: captured }
    })

    return NextResponse.json({ success: !captured.skipped, ...captured })
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Cron failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    )
  }
}
