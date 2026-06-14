import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { FALLBACK_QUERY_TIMEOUT_MS, fallbackCapabilities, fallbackTools } from '@/lib/launch-fallbacks'
import { withTimeout } from '@/lib/promise-timeout'
import { ComparePlayground } from '@/components/tools/compare-playground'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Compare AI Coding Tools',
  description: 'Side-by-side capability comparison of AI coding tools.',
}

export const revalidate = 3600

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ tools?: string }>
}) {
  const { tools: toolsParam } = await searchParams
  const supabase = await createClient()

  const toolsResult = await withTimeout(
    supabase
      .from('tools')
      .select('id, name, slug')
      .order('name'),
    FALLBACK_QUERY_TIMEOUT_MS,
    'compare tools list',
  ).then(
    (result) => ({ ...result, degraded: false }),
    () => ({ data: fallbackTools, degraded: true }),
  )

  const allTools = toolsResult.data

  const selectedSlugs =
    toolsParam?.split(',').filter(Boolean) || allTools?.map((t) => t.slug) || []

  const selectedToolsResult = toolsResult.degraded
    ? {
        data: fallbackTools.filter((tool) => selectedSlugs.includes(tool.slug)),
        degraded: true,
      }
    : await withTimeout(
        supabase
          .from('tools')
          .select('id, name, slug, company_slug')
          .in('slug', selectedSlugs)
          .order('name'),
        FALLBACK_QUERY_TIMEOUT_MS,
        'compare selected tools',
      ).then(
        (result) => ({ ...result, degraded: false }),
        () => ({
          data: fallbackTools.filter((tool) => selectedSlugs.includes(tool.slug)),
          degraded: true,
        }),
      )

  const selectedTools = selectedToolsResult.data
  const toolIds = selectedTools?.map((t) => t.id) || []

  const { data: capabilities } = selectedToolsResult.degraded
    ? {
        data: fallbackCapabilities.filter((capability) =>
          toolIds.includes(capability.tool_id),
        ),
      }
    : await withTimeout(
        supabase
          .from('ecosystem_status')
          .select('*')
          .in('tool_id', toolIds)
          .order('category'),
        FALLBACK_QUERY_TIMEOUT_MS,
        'compare capabilities',
      ).catch(() => ({
        data: fallbackCapabilities.filter((capability) =>
          toolIds.includes(capability.tool_id),
        ),
      }))

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <h1 className="mb-4 text-4xl font-bold tracking-tight text-[hsl(var(--fg))]">Compare Tools</h1>
      <p className="mb-6 max-w-2xl text-lg text-[hsl(var(--fg-secondary))]">
        Side-by-side capability comparison across AI coding tools.
      </p>

      <Link
        href="/which-tool"
        className="mb-8 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--pillar-system-border))] bg-[hsl(var(--pillar-system-surface))] px-4 py-2 text-sm text-[hsl(var(--fg-secondary))] transition-all hover:border-[hsl(var(--pillar-system))] hover:text-[hsl(var(--fg))]"
      >
        <span className="font-mono-data text-[10px] tracking-wider uppercase text-[hsl(var(--pillar-system))]">
          Not sure which to compare?
        </span>
        <span>Take the wizard &rarr;</span>
      </Link>

      {/* Tool selector */}
      <div className="mb-8 flex flex-wrap gap-2">
        {allTools?.map((tool) => {
          const isSelected = selectedSlugs.includes(tool.slug)
          return (
            <a
              key={tool.slug}
              href={`/compare?tools=${
                isSelected
                  ? selectedSlugs.filter((s) => s !== tool.slug).join(',')
                  : [...selectedSlugs, tool.slug].join(',')
              }`}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                isSelected
                  ? 'border-[hsl(var(--border-hover))] bg-[hsl(var(--bg-muted))] text-[hsl(var(--fg))]'
                  : 'border-[hsl(var(--border-base))] text-[hsl(var(--fg-muted))] hover:border-[hsl(var(--border-hover))] hover:text-[hsl(var(--fg-secondary))]'
              }`}
            >
              {tool.name}
            </a>
          )
        })}
      </div>

      <ComparePlayground
        tools={selectedTools || []}
        capabilities={capabilities || []}
      />
    </div>
  )
}
