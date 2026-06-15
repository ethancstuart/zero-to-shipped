import { beforeEach, describe, expect, it, vi } from "vitest";

const captureException = vi.fn();
const createClient = vi.fn();
const log = vi.fn();

vi.mock("@sentry/nextjs", () => ({ captureException }));
vi.mock("@/lib/logger", () => ({ log }));
vi.mock("@supabase/supabase-js", () => ({ createClient }));

describe("withCronMonitoring", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
  });

  it("still runs the cron body when the monitor start write fails", async () => {
    const insert = vi.fn(() => {
      throw new Error("Supabase upstream returned Cloudflare 522");
    });
    createClient.mockReturnValue({
      from: vi.fn(() => ({ insert })),
    });

    const { withCronMonitoring } = await import("@/lib/cron-monitor");
    const fn = vi.fn().mockResolvedValue({ itemsProcessed: 1 });

    await expect(withCronMonitoring("weekly-digest", fn)).resolves.toBeUndefined();

    expect(fn).toHaveBeenCalledTimes(1);
    expect(captureException).not.toHaveBeenCalled();
  });

  it("captures the cron body error even if the monitor failure write fails", async () => {
    const insertSingle = vi.fn().mockResolvedValue({ data: { id: "run-1" } });
    const select = vi.fn(() => ({ single: insertSingle }));
    const insert = vi.fn(() => ({ select }));
    const update = vi.fn(() => {
      throw new Error("monitor write failed");
    });
    createClient.mockReturnValue({
      from: vi.fn(() => ({ insert, update })),
    });

    const { withCronMonitoring } = await import("@/lib/cron-monitor");
    const bodyError = new Error("body failed");

    await expect(
      withCronMonitoring("weekly-digest", async () => {
        throw bodyError;
      }),
    ).rejects.toThrow("body failed");

    expect(captureException).toHaveBeenCalledWith(bodyError, {
      tags: { cron: "weekly-digest" },
    });
    expect(log).toHaveBeenCalledWith(
      "warn",
      "Cron monitor failure write failed",
      expect.objectContaining({ cron: "weekly-digest", runId: "run-1" }),
    );
  });

  it("logs and continues when the monitor completion write fails", async () => {
    const insertSingle = vi.fn().mockResolvedValue({ data: { id: "run-1" } });
    const select = vi.fn(() => ({ single: insertSingle }));
    const insert = vi.fn(() => ({ select }));
    const update = vi.fn(() => {
      throw new Error("completion write failed");
    });
    createClient.mockReturnValue({
      from: vi.fn(() => ({ insert, update })),
    });

    const { withCronMonitoring } = await import("@/lib/cron-monitor");

    await expect(
      withCronMonitoring("weekly-digest", async () => ({ itemsProcessed: 1 })),
    ).resolves.toBeUndefined();

    expect(captureException).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(
      "warn",
      "Cron monitor completion write failed",
      expect.objectContaining({ cron: "weekly-digest", runId: "run-1" }),
    );
  });
});
