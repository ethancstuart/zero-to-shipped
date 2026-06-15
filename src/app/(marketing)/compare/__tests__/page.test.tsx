import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createClientMock = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

function createUnavailableSupabaseClient() {
  return {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        order: vi.fn().mockRejectedValue(new Error("Supabase unavailable")),
      })),
    })),
  };
}

describe("/compare page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createClientMock.mockResolvedValue(createUnavailableSupabaseClient());
  });

  it("renders fallback capabilities when Supabase is unavailable", async () => {
    const { default: ComparePage } = await import("../page");

    const element = await ComparePage({
      searchParams: Promise.resolve({ tools: "codex,cursor" }),
    });
    const html = renderToString(element);

    expect(html).toContain("Compare Tools");
    expect(html).toContain("Codex");
    expect(html).toContain("Cursor");
    expect(html).toContain("Best fit for your priorities");
  });
});
