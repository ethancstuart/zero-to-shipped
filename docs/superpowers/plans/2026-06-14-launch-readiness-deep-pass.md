# Launch Readiness Deep Pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Drive Zero to Ship / Prototype Studio to a free public launch state with a deep pass across content, design, product capability, and technical confidence.

**Architecture:** Treat the work as an audit-and-fix launch sprint. First create durable verification/reporting artifacts, then inspect the six launch tracks, then fix P0/P1/P2 findings in priority order and document residual risks.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind v4, Supabase, Resend, Sentry, Vitest, Playwright, Vercel.

---

## File Structure

- Create: `scripts/launch-route-check.ts`
  - Local route smoke checker for public launch-critical routes.
  - Fetches a fixed manifest against `http://localhost:3000` by default.
  - Fails on non-2xx/3xx responses and prints per-route status.
- Create: `docs/launch/launch-readiness-report.md`
  - The working and final report for the deep pass.
  - Tracks findings, shipped fixes, verification evidence, manual tasks, and residual risks.
- Modify as findings require:
  - `src/app/(marketing)/page.tsx`
  - `src/components/hero/hero-section.tsx`
  - `src/components/homepage/*`
  - `src/components/layout/marketing-nav.tsx`
  - `src/components/layout/mobile-menu.tsx`
  - `src/components/layout/footer.tsx`
  - `src/app/(marketing)/for/[slug]/page.tsx`
  - `src/app/(marketing)/which-tool/page.tsx`
  - `src/app/(marketing)/which-tool/advanced/page.tsx`
  - `src/components/decision-matrix/*`
  - `src/app/(marketing)/tools/page.tsx`
  - `src/app/(marketing)/tools/[company]/page.tsx`
  - `src/app/(marketing)/learn/page.tsx`
  - `src/app/(marketing)/learn/[slug]/page.tsx`
  - `src/app/(marketing)/build/page.tsx`
  - `src/app/(marketing)/build/[slug]/page.tsx`
  - `src/app/(marketing)/pulse/page.tsx`
  - `src/app/(marketing)/pulse/[slug]/page.tsx`
  - `src/app/(marketing)/system/page.tsx`
  - `src/app/(marketing)/system/observatory/page.tsx`
  - `src/app/(marketing)/showcase/page.tsx`
  - `src/app/(marketing)/ask/page.tsx`
  - `content/**/*.mdx`
  - `docs/launch/*.md`
  - `docs/launch-content/*.md`
- Do not revert user-owned changes:
  - `src/content/modules/*.json`
  - existing untracked `docs/launch/` files

## Launch Severity Rubric

- P0: Broken primary route, build failure, app crash, blocked free public flow, serious trust/security issue.
- P1: Confusing first impression, broken launch-critical UI, weak/missing capability explanation, bad mobile experience on key pages, stale paywall blocking free exploration.
- P2: Content polish, visual hierarchy improvements, metadata/social polish, non-critical accessibility or empty-state improvements.
- P3: Nice-to-have polish that should not delay launch.

---

### Task 1: Create Launch Report Artifact

**Files:**
- Create: `docs/launch/launch-readiness-report.md`

- [ ] **Step 1: Create the report with the exact working structure**

Use `apply_patch` to add:

```markdown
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
| Lint | Pending | Not run yet |
| Content validation | Pending | Not run yet |
| Unit tests | Pending | Not run yet |
| Production build | Pending | Not run yet |
| Route smoke check | Pending | Not run yet |
| Browser walkthrough | Pending | Not run yet |

## Findings

| ID | Severity | Track | Surface | Finding | Fix status |
| --- | --- | --- | --- | --- | --- |

## Shipped Fixes

No fixes shipped yet.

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

Pending review.

### Launch Packaging

Pending review.

## Manual Launch Tasks

| Task | Owner | Status |
| --- | --- | --- |
| Re-authenticate GitHub CLI if hosted PR/CI checks are needed | Ethan | Open |

## Residual Risks

No residual risks documented yet.
```

- [ ] **Step 2: Commit the report scaffold**

Run:

```bash
git add docs/launch/launch-readiness-report.md
git commit -m "docs: add launch readiness report scaffold"
```

Expected: commit succeeds and does not include user-owned module timestamp changes.

---

### Task 2: Add Route Smoke Checker

**Files:**
- Create: `scripts/launch-route-check.ts`

- [ ] **Step 1: Add the route smoke checker**

Use `apply_patch` to create:

```typescript
const baseUrl = process.env.LAUNCH_BASE_URL ?? "http://localhost:3000";

const routes = [
  "/",
  "/about",
  "/tools",
  "/which-tool",
  "/which-tool/advanced",
  "/compare",
  "/learn",
  "/build",
  "/pulse",
  "/system",
  "/system/observatory",
  "/showcase",
  "/ask",
  "/for/product-managers",
  "/for/business-analysts",
  "/for/project-managers",
  "/for/bi-engineers",
  "/library",
  "/resources",
  "/api/health",
  "/api/v1/tools",
  "/api/v1/stats",
] as const;

type RouteResult = {
  route: string;
  status: number | "ERROR";
  ok: boolean;
  message: string;
};

async function checkRoute(route: string): Promise<RouteResult> {
  const url = new URL(route, baseUrl);

  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      headers: {
        "user-agent": "zero-to-ship-launch-check/1.0",
      },
    });

    const ok = response.status >= 200 && response.status < 400;

    return {
      route,
      status: response.status,
      ok,
      message: ok ? "OK" : `${response.status} ${response.statusText}`,
    };
  } catch (error) {
    return {
      route,
      status: "ERROR",
      ok: false,
      message: error instanceof Error ? error.message : "Unknown fetch error",
    };
  }
}

const results = await Promise.all(routes.map(checkRoute));
const failed = results.filter((result) => !result.ok);

for (const result of results) {
  const marker = result.ok ? "PASS" : "FAIL";
  console.log(`${marker} ${result.status} ${result.route} ${result.message}`);
}

if (failed.length > 0) {
  console.error(`\n${failed.length} launch route checks failed.`);
  process.exit(1);
}

console.log(`\n${results.length} launch route checks passed.`);
```

- [ ] **Step 2: Run the checker without a dev server to verify expected failure**

Run:

```bash
npx tsx scripts/launch-route-check.ts
```

Expected: FAIL/ERROR output because no dev server is guaranteed to be running yet.

- [ ] **Step 3: Commit the checker**

Run:

```bash
git add scripts/launch-route-check.ts
git commit -m "test: add launch route smoke checker"
```

Expected: commit succeeds with only the route checker.

---

### Task 3: Establish Technical Baseline

**Files:**
- Modify: `docs/launch/launch-readiness-report.md`

- [ ] **Step 1: Run lint**

Run:

```bash
npm run lint
```

Expected: PASS or a concrete failure list.

- [ ] **Step 2: Run content validation**

Run:

```bash
npm run validate-content
```

Expected: PASS or a concrete content schema/frontmatter failure list.

- [ ] **Step 3: Run unit tests**

Run:

```bash
npm run test
```

Expected: PASS or concrete failing test names.

- [ ] **Step 4: Run production build**

Run:

```bash
npm run build
```

Expected: PASS or concrete build/runtime failure output.

- [ ] **Step 5: Update verification table**

Use `apply_patch` to replace each pending verification row with command results. Use exact wording like:

```markdown
| Lint | Pass | `npm run lint` completed successfully on 2026-06-14 |
| Content validation | Fail | `npm run validate-content` failed in `content/learn/lessons/example.mdx`: missing required `title` frontmatter |
```

- [ ] **Step 6: Fix any P0 baseline failures before continuing**

If lint, content validation, tests, or build fails, fix the failure in the smallest relevant file set, rerun the failing command, and update the report. Commit each fix separately:

```bash
git add <changed-files>
git commit -m "fix: resolve launch baseline failure"
```

Expected: all baseline checks pass or the report documents an external blocker that cannot be fixed locally.

---

### Task 4: Run Local Browser And Route Review

**Files:**
- Modify: `docs/launch/launch-readiness-report.md`
- Modify as needed: launch-critical UI files from the File Structure section

- [ ] **Step 1: Start the dev server**

Run:

```bash
npm run dev
```

Expected: dev server starts on `http://localhost:3000` or reports the selected alternate port.

- [ ] **Step 2: Run route smoke checker against the dev server**

Run:

```bash
npx tsx scripts/launch-route-check.ts
```

Expected: all route checks pass. If failures appear, add each failed route to the Findings table before fixing.

- [ ] **Step 3: Browser walkthrough desktop routes**

Open these routes in the browser at desktop width:

```text
/
/tools
/which-tool
/which-tool/advanced
/compare
/learn
/build
/pulse
/system/observatory
/showcase
/ask
/for/product-managers
/for/business-analysts
```

For each route, record:
- first impression
- visible console errors
- broken links/buttons
- confusing CTA or next step
- content/design/product-capability finding

- [ ] **Step 4: Browser walkthrough mobile routes**

Check these routes at mobile width:

```text
/
/tools
/which-tool
/learn
/pulse
/showcase
/for/product-managers
```

Record overflow, clipping, unreadable text, hidden CTAs, or mobile nav failures.

- [ ] **Step 5: Fix P0/P1 browser findings**

For each P0/P1 issue, make the smallest launch-focused fix, rerun the affected browser route, and update the Findings table status to Fixed.

- [ ] **Step 6: Commit browser fixes**

Run:

```bash
git add <changed-files>
git commit -m "fix: improve launch-critical browser flows"
```

Expected: commit includes only browser-flow fixes and report updates.

---

### Task 5: Product Narrative And Content Depth Pass

**Files:**
- Modify: `docs/launch/launch-readiness-report.md`
- Modify as needed:
  - `src/app/(marketing)/page.tsx`
  - `src/components/hero/hero-section.tsx`
  - `src/components/homepage/*`
  - `src/app/(marketing)/for/[slug]/page.tsx`
  - `content/learn/**/*.mdx`
  - `content/build/**/*.mdx`
  - `content/pulse/**/*.mdx`
  - `content/system/**/*.mdx`
  - `docs/launch/*.md`

- [ ] **Step 1: Read the brand voice**

Run:

```bash
sed -n '1,220p' docs/brand/voice.md
```

Expected: confirms the product voice constraints: practical, no hype, show the work, no exclamation points, no redundant "AI-powered."

- [ ] **Step 2: Audit the narrative path**

Review these files and write findings into the report:

```text
src/app/(marketing)/page.tsx
src/components/hero/hero-section.tsx
src/components/homepage/start-here-row.tsx
src/components/homepage/role-band.tsx
src/app/(marketing)/for/[slug]/page.tsx
src/components/layout/marketing-nav.tsx
src/components/layout/footer.tsx
```

Questions to answer in the report:
- What is the product?
- Who is it for?
- Why now?
- Why trust it?
- What should the visitor do first?

- [ ] **Step 3: Audit flagship content**

Review these content files and write findings into the report:

```text
content/pulse/briefs/2026-q2-ai-coding-landscape.mdx
content/build/walkthroughs/build-your-own-assistant-with-codex.mdx
content/build/walkthroughs/auth-with-claude-code.mdx
content/build/walkthroughs/api-with-gemini-cli.mdx
content/learn/guides/claude-code-101.mdx
content/learn/guides/git-101.mdx
content/learn/guides/git-102.mdx
content/learn/guides/git-103.mdx
content/learn/lessons/docs-security-testing.mdx
content/system/playbooks/builders-weekly-workflow.mdx
```

Mark content P1 if it is thin, stale, hype-heavy, missing the promised practical value, or undermines free launch trust.

- [ ] **Step 4: Fix highest-leverage content/narrative issues**

Fix P0/P1 content issues first. Keep edits aligned to `docs/brand/voice.md`: practical, short sentences, no hype, concrete actions.

- [ ] **Step 5: Validate content**

Run:

```bash
npm run validate-content
```

Expected: PASS.

- [ ] **Step 6: Commit content/narrative fixes**

Run:

```bash
git add <changed-files>
git commit -m "fix: sharpen launch narrative and flagship content"
```

Expected: commit includes content/narrative fixes and report updates.

---

### Task 6: Design And UX Pass

**Files:**
- Modify: `docs/launch/launch-readiness-report.md`
- Modify as needed:
  - `src/app/globals.css`
  - `src/app/(marketing)/page.tsx`
  - `src/components/hero/*`
  - `src/components/homepage/*`
  - `src/components/layout/marketing-nav.tsx`
  - `src/components/layout/mobile-menu.tsx`
  - `src/components/layout/footer.tsx`
  - `src/components/content/*`
  - `src/components/tools/*`
  - `src/components/decision-matrix/*`

- [ ] **Step 1: Audit visual system and repeated components**

Review:

```text
src/app/globals.css
src/components/hero/hero-section.tsx
src/components/homepage/bento-grid.tsx
src/components/homepage/pinned-pillars.tsx
src/components/content/content-card.tsx
src/components/content/tool-card.tsx
src/components/layout/marketing-nav.tsx
src/components/layout/mobile-menu.tsx
src/components/layout/footer.tsx
```

Record design findings in the report using the severity rubric.

- [ ] **Step 2: Fix P0/P1 design issues**

Fix issues that damage launch readiness:
- first viewport lacks clear hierarchy
- mobile nav or footer is broken
- key cards have unreadable/overlapping text
- CTAs are visually buried
- pages look unfinished or generic on launch-critical surfaces

- [ ] **Step 3: Run reduced motion and mobile checks if design changes touch motion/layout**

Run:

```bash
npm run test:e2e -- e2e/reduced-motion.spec.ts e2e/mobile.spec.ts
```

Expected: PASS, or concrete failures fixed before continuing.

- [ ] **Step 4: Commit design fixes**

Run:

```bash
git add <changed-files>
git commit -m "fix: polish launch-critical design surfaces"
```

Expected: commit includes design fixes and report updates.

---

### Task 7: Product Capability Pass

**Files:**
- Modify: `docs/launch/launch-readiness-report.md`
- Modify as needed:
  - `src/app/(marketing)/which-tool/page.tsx`
  - `src/app/(marketing)/which-tool/advanced/page.tsx`
  - `src/components/decision-matrix/wizard.tsx`
  - `src/components/decision-matrix/question-card.tsx`
  - `src/components/decision-matrix/result-card.tsx`
  - `src/app/(marketing)/ask/page.tsx`
  - `src/components/assistant/chat-widget.tsx`
  - `src/app/(marketing)/tools/page.tsx`
  - `src/app/(marketing)/tools/[company]/page.tsx`
  - `src/components/tools/compare-playground.tsx`
  - `src/app/(marketing)/system/observatory/page.tsx`
  - `src/app/(marketing)/showcase/page.tsx`

- [ ] **Step 1: Audit capability discovery**

For each surface, answer in the report: what useful thing can a visitor do here, what proves it works, and what should they do next?

Surfaces:

```text
/which-tool
/which-tool/advanced
/ask
/tools
/compare
/system/observatory
/showcase
/learning-paths
```

- [ ] **Step 2: Fix P0/P1 capability issues**

Fix issues such as:
- the useful moment is hidden below unclear setup text
- empty states do not explain what data means
- free launch flow asks for payment or premium status
- result states lack a clear next action
- product promise is present in code but invisible to visitors

- [ ] **Step 3: Run targeted tests**

Run:

```bash
npm run test -- src/lib/content/__tests__/recommend-next.test.ts src/lib/decision-matrix.test.ts src/lib/assistant/__tests__/page-context.test.ts
```

Expected: PASS, or concrete failures fixed before continuing.

- [ ] **Step 4: Commit product capability fixes**

Run:

```bash
git add <changed-files>
git commit -m "fix: clarify launch product capabilities"
```

Expected: commit includes capability fixes and report updates.

---

### Task 8: Launch Packaging Pass

**Files:**
- Modify: `docs/launch/launch-readiness-report.md`
- Modify as needed:
  - `docs/LAUNCH-RUNBOOK.md`
  - `docs/launch/launch-email.md`
  - `docs/launch/linkedin-drafts.md`
  - `docs/launch/walkthrough-edit-notes.md`
  - `docs/launch-content/README.md`
  - `docs/launch-content/zts-marketing-positioning-anchor.md`
  - `docs/gtm-month-1.md`

- [ ] **Step 1: Audit launch docs for current free-launch scope**

Review launch docs for stale payment, paid tier, Beehiiv, Buffer, and date assumptions. Record any stale blocker in the report.

- [ ] **Step 2: Fix launch docs that would mislead the launch push**

Update docs to reflect:
- free public launch
- no payment verification required
- content/design/product capability as the launch emphasis
- GitHub CLI requires re-auth for hosted checks
- any manual tasks Ethan still owns

- [ ] **Step 3: Commit launch packaging fixes**

Run:

```bash
git add docs/launch docs/launch-content docs/LAUNCH-RUNBOOK.md docs/gtm-month-1.md
git commit -m "docs: update launch packaging for free public launch"
```

Expected: commit includes only launch packaging updates and report updates.

---

### Task 9: Final Verification And Report

**Files:**
- Modify: `docs/launch/launch-readiness-report.md`

- [ ] **Step 1: Run final command suite**

Run:

```bash
npm run lint
npm run validate-content
npm run test
npm run build
```

Expected: all pass or report documents a concrete external blocker.

- [ ] **Step 2: Run final route smoke check**

With dev server running, run:

```bash
npx tsx scripts/launch-route-check.ts
```

Expected: all route checks pass.

- [ ] **Step 3: Run relevant E2E tests**

Run:

```bash
npm run test:e2e -- e2e/homepage.spec.ts e2e/mobile.spec.ts e2e/accessibility.spec.ts e2e/tools-flow.spec.ts
```

Expected: all pass or report documents exact failures and whether they block launch.

- [ ] **Step 4: Finalize report status**

Use `apply_patch` to set:

```markdown
Status: Ready / Not Ready
Decision: [clear launch recommendation]
```

Add:
- shipped fixes summary
- remaining P0/P1 blockers
- non-blocking P2/P3 backlog
- manual launch tasks
- suggested share order
- residual risks

- [ ] **Step 5: Commit final report**

Run:

```bash
git add docs/launch/launch-readiness-report.md
git commit -m "docs: finalize launch readiness report"
```

Expected: commit succeeds.

---

### Task 10: Update Notion Launch Tracker

**Files:**
- No local file changes required

- [ ] **Step 1: Append the required Launch Tracker entry**

Use the Notion Launch Tracker page and append:

```text
Last updated: 2026-06-14 | Days to launch: not scheduled | Completed this session: launch readiness deep pass, shipped fixes listed in `docs/launch/launch-readiness-report.md`, final verification recorded | Still open: manual launch tasks and residual risks listed in `docs/launch/launch-readiness-report.md` | P0 blockers: none unless the final report lists active P0 items
```

- [ ] **Step 2: Final git state check**

Run:

```bash
git status --short
```

Expected: only user-owned pre-existing changes remain, or no local changes remain if all work was committed.

- [ ] **Step 3: Final response**

Report:
- launch recommendation
- what changed
- verification commands and outcomes
- remaining manual tasks
- GitHub CLI auth limitation if hosted checks were not run
