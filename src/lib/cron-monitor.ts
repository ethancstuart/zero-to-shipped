import { createClient } from "@supabase/supabase-js";
import * as Sentry from "@sentry/nextjs";
import { log } from "@/lib/logger";

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}

interface CronResult {
  itemsProcessed?: number;
  metadata?: Record<string, unknown>;
}

export async function withCronMonitoring(
  name: string,
  fn: () => Promise<CronResult | void>,
): Promise<void> {
  const supabase = getServiceClient();
  const startTime = Date.now();
  let runId: string | undefined;

  // Insert run record
  try {
    const { data: run } = await supabase
      .from("cron_runs")
      .insert({ cron_name: name, status: "running" })
      .select()
      .single();
    runId = run?.id;
  } catch (error) {
    log("warn", "Cron monitor start write failed", {
      cron: name,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  log("info", "Cron started", { cron: name, runId });

  try {
    const result = await fn();
    const duration = Date.now() - startTime;

    if (runId) {
      try {
        await supabase
          .from("cron_runs")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
            duration_ms: duration,
            items_processed: result?.itemsProcessed ?? 0,
            metadata: result?.metadata ?? {},
          })
          .eq("id", runId);
      } catch (error) {
        log("warn", "Cron monitor completion write failed", {
          cron: name,
          runId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    log("info", "Cron completed", {
      cron: name,
      duration_ms: duration,
      items: result?.itemsProcessed,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (runId) {
      try {
        await supabase
          .from("cron_runs")
          .update({
            status: "failed",
            completed_at: new Date().toISOString(),
            duration_ms: duration,
            error_message: errorMessage,
          })
          .eq("id", runId);
      } catch (monitorError) {
        log("warn", "Cron monitor failure write failed", {
          cron: name,
          runId,
          error:
            monitorError instanceof Error
              ? monitorError.message
              : String(monitorError),
        });
      }
    }

    Sentry.captureException(error, { tags: { cron: name } });
    log("error", "Cron failed", {
      cron: name,
      duration_ms: duration,
      error: errorMessage,
    });
    throw error;
  }
}
