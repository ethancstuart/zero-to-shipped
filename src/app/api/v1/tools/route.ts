import { createClient } from '@/lib/supabase/server'
import { apiResponse, apiError, applyApiRateLimit } from '@/lib/api/response'
import { FALLBACK_QUERY_TIMEOUT_MS, fallbackTools } from '@/lib/launch-fallbacks'
import { log } from '@/lib/logger'
import { isTimeoutError, withTimeout } from '@/lib/promise-timeout'

export async function GET(request: Request) {
  const startTime = Date.now()
  const requestId =
    request.headers.get('x-request-id') || crypto.randomUUID()
  const route = '/api/v1/tools'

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
        .from('tools')
        .select('name, slug, category, current_version, last_release_date, description, website')
        .order('name'),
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
      const data = fallbackTools.map((tool) => ({
        name: tool.name,
        slug: tool.slug,
        category: tool.category,
        current_version: tool.current_version,
        last_release_date: tool.last_release_date,
        description: tool.description,
        website: tool.website,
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
        source: 'fallback',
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
