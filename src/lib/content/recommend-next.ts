/**
 * Recommend the next 3 modules a user should take.
 *
 * Pure function — no I/O. Combines:
 *   1. Prerequisite gating (only modules whose prereqs are completed).
 *   2. Skipping anything already completed.
 *   3. Per-role priority ordering, then natural module order as tie-breaker.
 *
 * The graph at /skill-tree highlights these. The dashboard's
 * RoleRecommendations component also uses this so the two surfaces stay
 * in lockstep instead of drifting apart.
 */

import type { ModuleStatus, RoleTrack } from '@/types'

/**
 * Per-role priority lists. Numbers reference module numbers from
 * MODULE_METADATA. Lower index = higher priority for that role. Modules
 * not listed fall back to natural numeric order at the end.
 */
export const ROLE_PRIORITIES: Record<RoleTrack, number[]> = {
  pm: [8, 7, 9, 15, 11],
  pjm: [8, 9, 14, 15, 13],
  ba: [7, 9, 10, 12, 8],
  bi: [9, 12, 13, 6, 14],
}

export interface RecommendModule {
  number: number
  prerequisites: number[]
}

export interface RecommendInput {
  modules: RecommendModule[]
  /** Status by module number. Modules with no entry are treated as locked. */
  statusByNumber: Map<number, ModuleStatus> | Record<number, ModuleStatus>
  /** Null role → recommendations are by numeric module order only. */
  roleTrack: RoleTrack | null
  /** Max recommendations to return. Defaults to 3. */
  limit?: number
}

function asMap(
  m: Map<number, ModuleStatus> | Record<number, ModuleStatus>,
): Map<number, ModuleStatus> {
  if (m instanceof Map) return m
  return new Map(Object.entries(m).map(([k, v]) => [Number(k), v]))
}

/**
 * Returns the module numbers a user should take next, in display order.
 * Always ≤ `limit` entries; can be empty if everything is completed or
 * everything is blocked.
 */
export function recommendNext(input: RecommendInput): number[] {
  const limit = input.limit ?? 3
  const status = asMap(input.statusByNumber)
  const completed = new Set<number>()
  for (const [num, s] of status) {
    if (s === 'completed') completed.add(num)
  }

  // Pool: not completed AND every prereq completed.
  const eligible: number[] = []
  for (const mod of input.modules) {
    if (completed.has(mod.number)) continue
    const allMet = mod.prerequisites.every((p) => completed.has(p))
    if (allMet) eligible.push(mod.number)
  }

  const priorities = input.roleTrack ? ROLE_PRIORITIES[input.roleTrack] : []
  const priorityIndex = new Map<number, number>()
  priorities.forEach((num, idx) => priorityIndex.set(num, idx))

  eligible.sort((a, b) => {
    const aIdx = priorityIndex.has(a) ? priorityIndex.get(a)! : Number.MAX_SAFE_INTEGER
    const bIdx = priorityIndex.has(b) ? priorityIndex.get(b)! : Number.MAX_SAFE_INTEGER
    if (aIdx !== bIdx) return aIdx - bIdx
    return a - b
  })

  return eligible.slice(0, limit)
}

/**
 * Plain-English explanation for a single recommended module. The strip
 * above the graph uses this to caption each card.
 */
export function explainRecommendation(
  moduleNumber: number,
  roleTrack: RoleTrack | null,
): string {
  if (!roleTrack) {
    return 'Next module in the natural sequence — unlocked by your completed prereqs.'
  }
  const priorities = ROLE_PRIORITIES[roleTrack]
  const rank = priorities.indexOf(moduleNumber)
  if (rank === 0) return `Top priority for your track — start here.`
  if (rank > 0) return `Priority ${rank + 1} for your track.`
  return 'Unlocked by your progress. Worth taking before the harder modules.'
}
