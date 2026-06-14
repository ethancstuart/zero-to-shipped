import { describe, expect, it } from 'vitest'
import { fallbackCapabilitiesForTools } from '@/lib/launch-fallbacks'

describe('fallbackCapabilitiesForTools', () => {
  it('remaps fallback capability rows onto selected real tool ids by slug', () => {
    const capabilities = fallbackCapabilitiesForTools([
      { id: 'db-codex', slug: 'codex' },
      { id: 'db-cursor', slug: 'cursor' },
    ])

    expect(capabilities.length).toBeGreaterThan(0)
    expect(capabilities.every((capability) =>
      ['db-codex', 'db-cursor'].includes(capability.tool_id),
    )).toBe(true)
    expect(capabilities.some((capability) => capability.tool_id === 'db-codex')).toBe(true)
    expect(capabilities.some((capability) => capability.tool_id === 'db-cursor')).toBe(true)
  })
})
