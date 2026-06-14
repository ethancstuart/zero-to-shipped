export const FALLBACK_QUERY_TIMEOUT_MS = 4_000;

export const fallbackTools = [
  {
    id: "fallback-claude-code",
    name: "Claude Code",
    slug: "claude-code",
    company_slug: "anthropic",
    parent_company: "Anthropic",
    category: "cli",
    current_version: null,
    last_release_date: null,
    description:
      "Terminal-native AI coding agent for deep repository work and coordinated multi-file changes.",
    website: "https://docs.anthropic.com/en/docs/claude-code/overview",
    logo_url: null,
  },
  {
    id: "fallback-codex",
    name: "Codex",
    slug: "codex",
    company_slug: "openai",
    parent_company: "OpenAI",
    category: "agent",
    current_version: null,
    last_release_date: null,
    description:
      "Cloud and local AI software engineering agent for planning, editing, testing, and shipping code.",
    website: "https://openai.com/codex",
    logo_url: null,
  },
  {
    id: "fallback-cursor",
    name: "Cursor",
    slug: "cursor",
    company_slug: "cursor",
    parent_company: "Cursor",
    category: "ide",
    current_version: null,
    last_release_date: null,
    description:
      "AI-first code editor built around chat, inline editing, and familiar IDE workflows.",
    website: "https://cursor.com",
    logo_url: null,
  },
  {
    id: "fallback-gemini-cli",
    name: "Gemini CLI",
    slug: "gemini-cli",
    company_slug: "google",
    parent_company: "Google",
    category: "cli",
    current_version: null,
    last_release_date: null,
    description:
      "Command-line agent for Google Gemini workflows, codebase inspection, and automation.",
    website: "https://github.com/google-gemini/gemini-cli",
    logo_url: null,
  },
  {
    id: "fallback-windsurf",
    name: "Windsurf",
    slug: "windsurf",
    company_slug: "windsurf",
    parent_company: "Windsurf",
    category: "ide",
    current_version: null,
    last_release_date: null,
    description:
      "Agentic development environment for assisted coding inside an editor-style workflow.",
    website: "https://windsurf.com",
    logo_url: null,
  },
] as const;

const fallbackCapabilityRows = [
  ["fallback-claude-code", "Repository-wide edits", "agentic coding", true, "stable", 5],
  ["fallback-claude-code", "Terminal workflow", "developer workflow", true, "mature", 5],
  ["fallback-claude-code", "Guided non-engineer setup", "onboarding", true, "stable", 4],
  ["fallback-codex", "Repository-wide edits", "agentic coding", true, "stable", 5],
  ["fallback-codex", "Cloud task execution", "developer workflow", true, "stable", 5],
  ["fallback-codex", "Guided non-engineer setup", "onboarding", true, "stable", 4],
  ["fallback-cursor", "Inline editing", "developer workflow", true, "mature", 5],
  ["fallback-cursor", "Repository-wide edits", "agentic coding", true, "stable", 4],
  ["fallback-cursor", "Guided non-engineer setup", "onboarding", true, "mature", 5],
  ["fallback-gemini-cli", "Terminal workflow", "developer workflow", true, "beta", 4],
  ["fallback-gemini-cli", "Repository-wide edits", "agentic coding", true, "beta", 4],
  ["fallback-windsurf", "Inline editing", "developer workflow", true, "stable", 4],
  ["fallback-windsurf", "Repository-wide edits", "agentic coding", true, "stable", 4],
] as const;

export const fallbackCapabilities = fallbackCapabilityRows.map(
  ([tool_id, capability, category, supported, maturity, quality_score]) => ({
    id: `${tool_id}-${capability.toLowerCase().replaceAll(" ", "-")}`,
    tool_id,
    capability,
    category,
    supported,
    maturity,
    quality_score,
    notes: null,
    last_verified: null,
    verified_by: "manual",
  }),
);

export const fallbackStats = {
  toolsTracked: fallbackTools.length,
  contentPieces: 43,
  showcaseEntries: 4,
  totalReleases: 0,
  totalCostCents: 0,
};
