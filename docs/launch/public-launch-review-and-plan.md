# Public Launch Review And Plan

Date: 2026-06-14
Site: https://zerotoship.app
Launch mode: Free public launch
Decision: Soft public launch is acceptable; broad public announcement should wait for the final launch-consistency deployment and smoke check.

## Evidence

| Check | Result | Evidence |
| --- | --- | --- |
| Vercel production deployment | Pass | `vercel inspect https://zerotoship.app` resolved to deployment `dpl_6caNKV8gJvd6KEtbeYSq6jp2EnR5`, status `Ready` |
| Production route smoke | Pass | `LAUNCH_BASE_URL=https://zerotoship.app LAUNCH_ROUTE_TIMEOUT_MS=15000 npx tsx scripts/launch-route-check.ts` passed 26/26 routes |
| Production health | Pass | `/api/health` returned `healthy`; Supabase `up`, content `up`, env `up` |
| Local lint | Pass | `npm run lint` completed with exit 0 |
| Content validation | Pass | `npm run validate-content` validated 43 files with 0 errors and 0 warnings |
| Unit tests | Pass | `npm run test` passed 32 files and 321 tests |
| Production build | Pass | `npm run build` compiled successfully and generated 138 static pages |

## Launch Findings

| ID | Severity | Finding | Resolution |
| --- | --- | --- | --- |
| PL-001 | P1 | `robots.txt` and `sitemap.xml` used generated Vercel deployment URLs instead of `https://zerotoship.app`. | Production URL resolution now prefers `NEXT_PUBLIC_SITE_URL`, then `https://zerotoship.app` for production builds. |
| PL-002 | P1 | Free-launch promise conflicted with old premium/full-access language in app surfaces and lifecycle emails. | Launch branch removes paid gates from key signed-in surfaces and rewrites lifecycle CTAs to free-launch language. |
| PL-003 | P2 | Some metadata titles repeated `Prototype Studio`. | Dynamic Learn, Build, Pulse, System, and Transparency metadata now rely on the root title template. |
| PL-004 | P2 | Launch documentation did not reflect production state. | Readiness report and checklist updated. |

## Forward Plan

1. Set `NEXT_PUBLIC_SITE_URL=https://zerotoship.app` in Vercel Production.
2. Merge and deploy this launch-consistency branch.
3. Verify production deployment is `Ready`.
4. Run production route smoke against `https://zerotoship.app`.
5. Verify `robots.txt` and `sitemap.xml` use `https://zerotoship.app`.
6. Run a final stale-copy scan for old paid CTAs.
7. Post LinkedIn Variation C first; use the builder/meta-narrative version as the follow-up.
8. Watch logs, health, comments, and qualitative feedback for the first 4 hours.
