import { describe, it, expect } from 'vitest'
import { matchContext, getStarterQuestions } from '../page-context'

describe('matchContext', () => {
  it('identifies the homepage', () => {
    expect(matchContext('/').kind).toBe('home')
    expect(matchContext('/?utm=x').kind).toBe('home')
  })

  it('identifies wizard variants', () => {
    expect(matchContext('/which-tool').kind).toBe('which-tool')
    expect(matchContext('/which-tool/advanced').kind).toBe('which-tool')
  })

  it('identifies tools at every depth', () => {
    expect(matchContext('/tools').kind).toBe('tools-index')
    const company = matchContext('/tools/anthropic')
    expect(company.kind).toBe('tool-company')
    expect(company.kind === 'tool-company' && company.company).toBe('anthropic')
    const product = matchContext('/tools/anthropic/claude-code')
    expect(product.kind).toBe('tool')
    expect(product.kind === 'tool' && product.product).toBe('claude-code')
  })

  it('identifies pulse and learn pages', () => {
    expect(matchContext('/pulse').kind).toBe('pulse-index')
    const pulseDetail = matchContext('/pulse/weekly-digest-2026-06-08')
    expect(pulseDetail.kind).toBe('pulse-detail')
    expect(matchContext('/learn').kind).toBe('learn-index')
    expect(matchContext('/learn/setup-and-first-build').kind).toBe('learn-detail')
  })

  it('identifies role landings', () => {
    const role = matchContext('/for/product-managers')
    expect(role.kind).toBe('for-role')
    expect(role.kind === 'for-role' && role.slug).toBe('product-managers')
  })

  it('falls through to default for unknown paths', () => {
    expect(matchContext('/transparency').kind).toBe('default')
    expect(matchContext('/library/foo').kind).toBe('default')
  })

  it('strips trailing slashes', () => {
    expect(matchContext('/pulse/').kind).toBe('pulse-index')
    expect(matchContext('/tools/anthropic/').kind).toBe('tool-company')
  })
})

describe('getStarterQuestions', () => {
  it('always returns exactly 3 starters', () => {
    const paths = [
      '/',
      '/which-tool',
      '/tools',
      '/tools/anthropic',
      '/tools/anthropic/claude-code',
      '/pulse',
      '/pulse/some-brief',
      '/learn',
      '/learn/prompt-engineering',
      '/compare',
      '/for/product-managers',
      '/system/observatory',
      '/transparency',
    ]
    for (const p of paths) {
      const starters = getStarterQuestions(p)
      expect(starters.length).toBe(3)
      for (const s of starters) {
        expect(s.label).toBeTruthy()
        expect(s.query.length).toBeGreaterThan(10)
      }
    }
  })

  it('suggests the wizard on the homepage', () => {
    const starters = getStarterQuestions('/')
    expect(starters.some((s) => /wizard/i.test(s.label))).toBe(true)
  })

  it('suggests a peer comparison on a tool page', () => {
    const starters = getStarterQuestions('/tools/anthropic/claude-code')
    expect(starters.some((s) => /Cursor/.test(s.query))).toBe(true)
  })

  it('suggests "related content" on a pulse brief page', () => {
    const starters = getStarterQuestions('/pulse/weekly-digest-2026-06-08')
    expect(starters.some((s) => /related/i.test(s.label))).toBe(true)
  })

  it('tailors role-landing starters to the role slug', () => {
    const starters = getStarterQuestions('/for/business-analysts')
    expect(starters.some((s) => /business analyst/i.test(s.query))).toBe(true)
  })
})
