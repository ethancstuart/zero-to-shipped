# Hard Launch Readiness Plan

Date: 2026-06-14
Launch mode: Hard public launch through Substack, LinkedIn, and direct traffic
Decision: Do not hard launch until every gate below is green.

## Hard Launch Standard

Prototype Studio is hard-launch ready only when a cold visitor can land from Substack or LinkedIn, understand the product in one minute, follow a complete first-user path, trust the free-launch promise, and encounter no degraded core dependency during launch monitoring.

This is stricter than soft-launch readiness. A passing route smoke test is not enough.

## Required Launch Gates

| Gate | Required State | Current State | Owner |
| --- | --- | --- | --- |
| Production availability | Vercel production deployment is Ready and 26/26 launch routes pass | Green | Codex |
| Supabase reliability | `/api/health` remains `healthy` across repeated checks before posting and a launch monitor stays running during traffic push | Green at 45-second launch cadence; monitor required during launch | Codex/Ethan |
| First-user product journey | Visitor can complete homepage -> role page -> build/learn path -> assistant/tools -> sign-in redirect -> dashboard/progress surfaces without public confusion | Green for public and signed-out redirect journey | Codex |
| Free-launch consistency | No launch-visible paid/full-access/premium CTA contradicts the free launch | Green on certifier stale-copy scan | Codex |
| Substack launch package | Long-form launch essay has clear story, product links, audience framing, and CTA | Drafted in `docs/launch/substack-hard-launch-essay.md` | Ethan/Codex |
| LinkedIn launch package | Final post, first comment URL, follow-up post, and reply plan are ready | Drafted in `docs/launch/linkedin-hard-launch-sequence.md` | Ethan/Codex |
| Monitoring runbook | First 4-hour watch plan covers Vercel, Supabase, health, logs, signups, assistant failures, and feedback | Checklist and feedback log created | Ethan/Codex |
| Feedback capture | One place to collect bugs, objections, testimonials, and follow-up content ideas | `docs/launch/hard-launch-feedback-log.md` | Ethan/Codex |

## Execution Plan

1. Warm and monitor production health before posting:

```bash
env LAUNCH_BASE_URL=https://zerotoship.app LAUNCH_HEALTH_SAMPLES=20 LAUNCH_HEALTH_INTERVAL_MS=45000 npx tsx scripts/launch-health-monitor.ts
```

Keep this running in a terminal during the first traffic push. If any sample fails, pause public posting and investigate Supabase/Vercel before continuing.

2. Run hard-launch certification:

```bash
env LAUNCH_BASE_URL=https://zerotoship.app HARD_LAUNCH_HEALTH_SAMPLES=5 HARD_LAUNCH_HEALTH_INTERVAL_MS=45000 npx tsx scripts/hard-launch-certify.ts
```

3. Run production route smoke:

```bash
env LAUNCH_BASE_URL=https://zerotoship.app LAUNCH_ROUTE_TIMEOUT_MS=15000 npx tsx scripts/launch-route-check.ts
```

4. Inspect Vercel production:

```bash
vercel inspect https://zerotoship.app
```

5. Run the first-user public journey certification using the hard-launch certifier route checks and manual browser review for any authenticated-only surfaces that require Google sign-in.

6. Hard launch only if:

- [x] Vercel production is Ready.
- [x] 26/26 production route checks pass.
- [x] `/api/health` is healthy across repeated checks at launch cadence.
- [ ] Launch health monitor is running at 45-second cadence during the posting window.
- [x] First-user public journey is certified.
- [x] Substack essay is final.
- [x] LinkedIn sequence is final.
- [ ] Monitoring owner/time block is set.
- [x] No P0/P1 known issues remain.

If any box is not checked, do not launch broadly.
