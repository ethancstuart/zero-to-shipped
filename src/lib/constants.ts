// Public site URL. Resolution order:
//   1. NEXT_PUBLIC_SITE_URL (explicit override — preferred for prod)
//   2. https://zerotoship.app for production builds
//   3. VERCEL_URL for preview builds, https-prefixed
//   4. https://zerotoship.app as the final fallback
const PROD_SITE_URL = 'https://zerotoship.app';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_ENV === 'production'
    ? PROD_SITE_URL
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : PROD_SITE_URL);

export const siteConfig = {
  name: 'Prototype Studio',
  description: 'Learn to build real products with AI. Watch sessions. Follow guides. Set up your own agent system.',
  url: SITE_URL,
  ogImage: `${SITE_URL}/og-default.png`,
  creator: 'Prototype Studio',
  keywords: [
    'AI prototyping',
    'vibe coding',
    'claude code',
    'cursor',
    'gemini cli',
    'AI agents',
    'build with AI',
  ],
};

export const TIER_LABELS = {
  foundations: "Tier 1: Foundations",
  intermediate: "Tier 2: Intermediate",
  advanced: "Tier 3: Advanced",
  capstone: "Capstone",
} as const;

export const ROLE_LABELS = {
  pm: "Product Manager",
  pjm: "Project Manager",
  ba: "Business Analyst",
  bi: "BI Engineer",
} as const;

export const TOOL_LABELS = {
  "claude-code": "Claude Code",
  cursor: "Cursor",
} as const;
