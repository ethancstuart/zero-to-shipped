import { beforeEach, describe, expect, it, vi } from "vitest";
import * as Sentry from "@sentry/nextjs";
import { supabaseBreaker } from "@/lib/circuit-breaker";

vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
}));

vi.mock("@/lib/cron-monitor", () => ({
  withCronMonitoring: vi.fn(
    async (
      _name: string,
      fn: () => Promise<{ itemsProcessed?: number; metadata?: Record<string, unknown> } | void>,
    ) => {
      await fn();
    },
  ),
}));

vi.mock("@/lib/intelligence/adapters/registry", () => ({
  getAdapter: vi.fn(),
}));

vi.mock("@/lib/intelligence/classifier", () => ({
  classifyRelease: vi.fn(),
}));

vi.mock("@/lib/intelligence/staleness", () => ({
  checkContentStaleness: vi.fn(),
}));

const cloudflare522 = `<!DOCTYPE html>
<html>
  <head><title>supabase.co | 522: Connection timed out</title></head>
  <body>Cloudflare Host Error aiirjtjnqtsttuigfdgd.supabase.co</body>
</html>`;

const createClientMock = vi.fn();

vi.mock("@supabase/supabase-js", () => ({
  createClient: createClientMock,
}));

function createSupabaseMock(error: Error) {
  return {
    from: vi.fn((table: string) => {
      if (table !== "tools") {
        throw new Error(`Unexpected table ${table}`);
      }
      return {
        select: vi.fn(() => ({
          order: vi.fn().mockResolvedValue({ data: null, error }),
        })),
      };
    }),
  };
}

describe("tool-intelligence cron", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    supabaseBreaker.reset();
    process.env.CRON_SECRET = "test-cron-secret";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
  });

  it("skips transient Supabase 522s without reporting them as cron exceptions", async () => {
    createClientMock.mockReturnValue(createSupabaseMock(new Error(cloudflare522)));
    const { GET } = await import("../tool-intelligence/route");

    const response = await GET(
      new Request("https://example.com/api/cron/tool-intelligence", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      results: [],
      processedAt: expect.any(String),
      success: false,
      skipped: "supabase_unavailable",
      stage: "fetch_tools",
    });
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });
});
