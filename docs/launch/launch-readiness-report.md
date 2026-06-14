# Launch Readiness Report

Last updated: 2026-06-14
Launch mode: Free public launch
Payments: Out of scope except stale blockers

## Executive Status

Status: In progress
Decision: Not ready until this report is complete

## Launch Bar

A cold visitor understands the product, finds a valuable path within 30 seconds, experiences at least one useful product moment, and hits no obvious trust-breaking issues.

## Verification Evidence

| Check | Status | Evidence |
| --- | --- | --- |
| Lint | Pass | `npm run lint` completed successfully on 2026-06-14 after launch resilience and metadata fixes |
| Content validation | Pass | `npm run validate-content` completed successfully on 2026-06-14 after escalated rerun for sandbox `tsx` IPC; 43 files, 0 errors, 0 warnings |
| Unit tests | Pass | `npm run test` completed successfully on 2026-06-14 after fixing a content loader race; 32 files, 321 tests passed |
| Production build | Pass | `npm run build` completed successfully on 2026-06-14 after copying ignored `.env.local` into the worktree and rerunning outside sandbox; 138 static pages generated |
| Targeted launch resilience lint | Pass | `npm run lint -- src/lib/launch-fallbacks.ts src/lib/__tests__/launch-fallbacks.test.ts src/lib/content/loader.ts 'src/app/(marketing)/compare/page.tsx' 'src/app/(marketing)/tools/[company]/page.tsx' src/app/api/v1/compare/route.ts src/app/api/v1/pulse/route.ts src/app/api/v1/showcase/route.ts scripts/launch-route-check.ts` completed successfully on 2026-06-14 |
| Targeted launch resilience tests | Pass | `npm run test -- src/lib/__tests__/launch-fallbacks.test.ts src/app/api/v1/__tests__/endpoints.test.ts` completed successfully on 2026-06-14; 2 files, 8 tests passed |
| Route smoke check | Pass | `npx tsx scripts/launch-route-check.ts --base-url http://localhost:3000 --timeout-ms 12000` completed successfully on 2026-06-14; 26 routes passed, including company tools and core v1 compare/pulse/showcase routes |
| Browser walkthrough | Pass | In-app browser checked `/`, `/tools`, `/compare`, `/system/observatory`, and `/showcase`; pages were non-blank, had expected H1s, no horizontal overflow, and no captured console errors |
| Metadata title check | Pass | In-app browser checked `/`, `/tools`, `/compare`, `/pulse`, `/system/observatory`, `/showcase`, `/about`, `/learn`, `/build`, `/system`, `/which-tool`, and `/which-tool/advanced`; no double `Prototype Studio` suffixes remained |

## Findings

| ID | Severity | Track | Surface | Finding | Fix status |
| --- | --- | --- | --- | --- | --- |
| LR-001 | High | Technical Launch Confidence | Supabase-backed public routes | During local launch smoke, `/`, `/tools`, `/compare`, `/pulse`, `/system/observatory`, `/showcase`, `/api/v1/tools`, and `/api/v1/stats` could take 15-90 seconds when Supabase returned Cloudflare 522s or hung. This made launch-critical pages dependent on a single slow external service. | Fixed with bounded Supabase timeouts, fallback launch data, degraded API metadata, expanded route smoke coverage, and revised health semantics |
| LR-002 | Medium | Design And UX | Compare capability matrix | React emitted a missing key warning while rendering grouped capability rows. | Fixed with keyed fragments |
| LR-003 | Low | Design And UX | Observatory SVG charts | React emitted repeated SVG `<title>` child warnings. | Fixed with template-string title nodes |
| LR-004 | Medium | Product Narrative / SEO | Marketing metadata | Launch-critical browser tabs rendered double site names, for example `AI Coding Tools — Prototype Studio — Prototype Studio`, because page metadata repeated the root layout title suffix. | Fixed for core launch and marketing decision routes |
| LR-005 | Medium | Technical Launch Confidence | Content loader tests | Full test suite could fail nondeterministically when concurrent content-loader tests deleted a draft fixture after `readdir` but before `stat`. | Fixed by making directory traversal skip entries that disappear mid-walk |

## Shipped Fixes

- Added `withTimeout` for bounded server-side dependency calls.
- Added launch fallback data for public tool, comparison, showcase, and stats surfaces.
- Updated public marketing pages and core v1 API routes to degrade quickly during Supabase outages.
- Updated `/api/health` so unavailable Supabase is reported as `degraded` instead of `unhealthy`, because the public app now has fallback behavior.
- Fixed React warnings in the observatory SVG charts and compare capability matrix.
- Cleaned core marketing metadata titles so the root layout adds the site suffix exactly once.
- Hardened the content loader against files removed during directory traversal.

## Track Notes

### Product Narrative

Pending review.

### Content Depth

Pending review.

### Design And UX

Pending review.

### Product Capability

Pending review.

### Technical Launch Confidence

Baseline checks passed. Route smoke now passes across all launch-critical URLs after resilience fixes.

Notes:
- The worktree needed the ignored local `.env.local` copied from the main checkout before `next build` could collect page data for cron routes that initialize Supabase.
- `npm run validate-content` and the first `npm run build` attempt hit sandbox `tsx`/Turbopack IPC or process-binding restrictions. Escalated reruns produced the meaningful signal.
- `npm run build` logs that `content-source` is missing during `sync-content`, but `prebuild` is configured as `npm run sync-content || true`, and the build completed from committed content.
- Build warnings to monitor, not current blockers: Sentry `disableLogger` deprecation, Next.js `middleware` to `proxy` deprecation, Turbopack workspace-root warning in the local worktree, and Upstash Redis missing with in-memory fallback.
- Supabase connectivity was unstable during local verification, including Cloudflare 522 responses from `aiirjtjnqtsttuigfdgd.supabase.co`. Public routes now render with fallback data instead of blocking on that outage.

### Launch Packaging

Pending review.

## Manual Launch Tasks

| Task | Owner | Status |
| --- | --- | --- |
| Re-authenticate GitHub CLI if hosted PR/CI checks are needed | Ethan | Open |

## Residual Risks

- Supabase production connectivity should still be checked before announcing launch; the app now degrades quickly, but live dynamic data will remain stale/fallback while Supabase is unreachable.
- Broader content/design review is still pending beyond the browser smoke surfaces documented above.
