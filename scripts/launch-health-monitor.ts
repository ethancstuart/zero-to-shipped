const baseUrl = process.env.LAUNCH_BASE_URL ?? "https://zerotoship.app";
const intervalMs = Number(process.env.LAUNCH_HEALTH_INTERVAL_MS ?? "45000");
const timeoutMs = Number(process.env.LAUNCH_HEALTH_TIMEOUT_MS ?? "15000");
const samples = Number(process.env.LAUNCH_HEALTH_SAMPLES ?? "20");

type HealthPayload = {
  status?: string;
  checks?: {
    supabase?: {
      status?: string;
      latency_ms?: number;
      error?: string;
    };
  };
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function readHealth() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(new URL("/api/health", baseUrl), {
      signal: controller.signal,
      headers: {
        "user-agent": "zero-to-ship-launch-health-monitor/1.0",
      },
    });
    const payload = (await response.json()) as HealthPayload;
    return { response, payload };
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  console.log(
    `Launch health monitor target=${baseUrl} samples=${samples} interval=${intervalMs}ms`,
  );

  let failures = 0;

  for (let index = 0; index < samples; index++) {
    const started = Date.now();
    const { response, payload } = await readHealth();
    const supabase = payload.checks?.supabase;
    const ok =
      response.ok &&
      payload.status === "healthy" &&
      supabase?.status === "up";

    if (!ok) failures += 1;

    console.log(
      `${ok ? "PASS" : "FAIL"} ${index + 1}/${samples} http=${response.status} status=${String(
        payload.status,
      )} supabase=${String(supabase?.status)} latency=${String(
        supabase?.latency_ms ?? "n/a",
      )}ms elapsed=${Date.now() - started}ms${
        supabase?.error ? ` error="${supabase.error}"` : ""
      }`,
    );

    if (index < samples - 1) await sleep(intervalMs);
  }

  if (failures > 0) {
    console.error(`\nLaunch health monitor failed with ${failures} failures.`);
    process.exit(1);
  }

  console.log("\nLaunch health monitor passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

export {};
