# Launch Readiness Deep Pass Design

## Context

Zero to Ship / Prototype Studio is close to public launch. The product is free for this launch pass, so payment readiness is out of scope except where old premium/paywall behavior blocks free access or confuses the visitor.

The launch bar is not just "the app builds." The launch bar is: a cold visitor understands the product, finds a valuable path within 30 seconds, experiences at least one useful product moment, and does not hit obvious trust-breaking issues.

Current local state includes user-owned in-flight changes in `src/content/modules/*.json` and untracked `docs/launch/` files. The pass will work with those changes and avoid reverting them.

## Goals

- Make the product publicly shareable with confidence.
- Prioritize content depth, design polish, and product capability over payment flows.
- Identify and fix launch blockers, especially broken free flows, weak first impressions, confusing navigation, thin content, and product capability that is present but under-explained.
- Leave a concise launch-readiness report with shipped fixes, remaining risks, and manual launch tasks.

## Non-Goals

- Do not build paid checkout or premium entitlement enforcement.
- Do not redesign the whole architecture.
- Do not add large new subsystems unless a missing surface is a launch blocker.
- Do not rewrite all content. Improve the highest-leverage pages and flows first.
- Do not reset, revert, or overwrite user-owned changes.

## Success Criteria

- Homepage and primary public routes clearly explain what the product is, who it is for, and what to do next.
- Content flagship pages feel substantive, current, and aligned with the brand voice.
- The product's core capability surfaces are discoverable and credible: tool directory, decision wizard, assistant, observatory/pulse, showcase, role paths, and learning content.
- Free users can explore the intended public product without being blocked by stale paywall assumptions.
- Mobile and desktop layouts avoid obvious clipping, overlap, broken nav, or unreadable sections.
- Key routes render without production-grade console errors.
- Build, lint, content validation, and relevant tests are run or any inability to run them is documented.
- Launch docs and Notion tracker reflect the final state.

## Review Tracks

### 1. Product Narrative

Assess whether the product answers: what is this, who is it for, why now, why trust it, and what should I do first?

Review surfaces:
- Homepage
- Primary navigation and footer
- Role landing pages
- About/trust surfaces
- CTA language
- Launch/social copy where it affects positioning

Fix patterns:
- Clarify the first-screen promise.
- Remove vague/hype language.
- Add or tighten trust signals.
- Make the next action obvious for a free user.

### 2. Content Depth

Audit the content that carries the product promise. The emphasis is on flagship quality, not exhaustive copy editing.

Review surfaces:
- Learning modules and guides
- Tool pages and comparisons
- Pulse/observatory content
- Role-specific content
- Launch docs in `docs/launch/`
- Brand voice alignment with `docs/brand/voice.md`

Fix patterns:
- Improve thin or generic copy on high-traffic pages.
- Tighten stale or inconsistent claims.
- Ensure content teaches review, judgment, and shipping, not only prompting.
- Prioritize pages likely to be opened during launch.

### 3. Design And UX

Evaluate whether the product feels intentionally designed and launch-worthy across desktop and mobile.

Review surfaces:
- Homepage
- Navigation and footer
- Content detail pages
- Tool directory/detail/comparison pages
- Wizard and assistant entry points
- Role pages
- Showcase/observatory pages
- Dark/light mode where applicable

Fix patterns:
- Improve hierarchy, spacing, readability, and first impressions.
- Repair mobile overflow, clipping, hidden CTAs, or awkward stacks.
- Strengthen the visual identity without adding decorative noise.
- Preserve accessibility and reduced-motion behavior.

### 4. Product Capability

Verify that the product's useful moments actually appear and feel valuable.

Review flows:
- First-time free visitor path
- Tool decision wizard
- Tool directory and detail pages
- Comparison/playground surfaces
- Assistant entry points and fallback states
- Observatory/Pulse surfaces
- Showcase surfaces
- Learning path discovery

Fix patterns:
- Surface the most valuable capability earlier.
- Explain what a tool does before asking for interaction.
- Add empty/error/loading states where missing.
- Remove stale premium locks from free launch flows.

### 5. Technical Launch Confidence

Run a launch-grade verification pass focused on visible reliability.

Checks:
- `npm run lint`
- `npm run validate-content`
- `npm run test`
- `npm run build`
- Relevant Playwright/browser route walkthroughs
- Console/network error review on key pages
- Broken internal links and missing route checks
- SEO metadata and OG route sanity checks
- Environment readiness for free launch: Supabase, Resend/email if used, analytics, Sentry, cron where visible

Fix patterns:
- Broken routes
- Build/lint/test failures
- Content parser failures
- Client/server boundary errors
- Missing metadata on launch-critical pages
- Console errors that damage trust

### 6. Launch Packaging

Make the launch state usable for the final human push.

Outputs:
- Shipped fixes summary
- Remaining launch blockers
- Non-blocking polish backlog
- Manual launch tasks
- Suggested share order
- Updated Notion Launch Tracker entry

Review surfaces:
- `docs/LAUNCH-RUNBOOK.md`
- `docs/launch/`
- GTM docs
- Notion Launch Tracker
- Git status and commit state

## Prioritization

Use this order when deciding what to fix:

1. Broken free user path or broken primary route.
2. First-impression issue on homepage, nav, role pages, or tool/wizard entry.
3. Content issue that weakens trust or makes the product feel shallow.
4. Product capability that exists but is hidden, confusing, or under-explained.
5. Mobile layout issue on important public pages.
6. SEO/social/share issue that affects launch packaging.
7. Nice-to-have polish.

## Deliverables

- Code/content/design fixes committed in focused commits.
- Verification evidence from local commands and browser checks.
- Final launch-readiness report in `docs/launch/launch-readiness-report.md`.
- Updated Notion Launch Tracker entry using the project-required session-end structure.

## Open Constraints

- GitHub CLI is installed but the current `gh` token is invalid. Local repo work can proceed; hosted GitHub PR/CI checks require re-authentication.
- Payments are intentionally out of scope for this free launch pass.
- Existing dirty files are treated as user-owned unless directly needed for launch readiness.
