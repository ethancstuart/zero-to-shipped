import { createClient } from '@/lib/supabase/server'
import { apiResponse, apiError, applyApiRateLimit } from '@/lib/api/response'
import { listContentByPillar } from '@/lib/content/loader'
import { FALLBACK_QUERY_TIMEOUT_MS } from '@/lib/launch-fallbacks'
import { log } from '@/lib/logger'
import { isTimeoutError, withTimeout } from '@/lib/promise-timeout'

export async function GET(request: Request) {
  const startTime = Date.now()
  const requestId =
    request.headers.get('x-request-id') || crypto.randomUUID()
  const route = '/api/v1/pulse'

  try {
    const rl = await applyApiRateLimit(request)
    if (rl.response) {
      log('info', 'API request rate limited', {
        requestId,
        route,
        method: 'GET',
        status: 429,
        duration_ms: Date.now() - startTime,
      })
      return rl.response
    }
    const { remaining } = rl

    const supabase = await createClient()

    const { data, error } = await withTimeout(
      supabase
        .from('content_index')
        .select('title, slug, summary, published_at, content_type, tags, external_url')
        .eq('pillar', 'pulse')
        .eq('status', 'published')
        .order('published_at', { ascending: false }),
      FALLBACK_QUERY_TIMEOUT_MS,
      route,
    )

    if (error) {
      log('error', 'API request failed', {
        requestId,
        route,
        method: 'GET',
        status: 500,
        duration_ms: Date.now() - startTime,
        error: error.message,
      })
      return apiError(error.message, 500)
    }

    const response = apiResponse(data, { count: data?.length ?? 0, remaining })
    log('info', 'API request', {
      requestId,
      route,
      method: 'GET',
      status: 200,
      duration_ms: Date.now() - startTime,
    })
    return response
  } catch (error) {
    if (isTimeoutError(error)) {
      const data = (await listContentByPillar('pulse')).map((item) => ({
        title: item.frontmatter.title,
        slug: item.frontmatter.slug,
        summary: null,
        published_at: item.frontmatter.publishedAt,
        content_type: item.frontmatter.type,
        tags: item.frontmatter.tags,
        external_url: null,
      }))

      log('error', 'API request degraded', {
        requestId,
        route,
        method: 'GET',
        status: 200,
        duration_ms: Date.now() - startTime,
        error: error.message,
      })
      return apiResponse(data, {
        count: data.length,
        remaining: undefined,
        degraded: true,
        source: 'content',
      })
    }

    log('error', 'API request failed', {
      requestId,
      route,
      method: 'GET',
      duration_ms: Date.now() - startTime,
      error: error instanceof Error ? error.message : String(error),
    })
    throw error
  }
}
