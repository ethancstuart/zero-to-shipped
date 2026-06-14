const baseUrl = process.env.LAUNCH_BASE_URL ?? "https://zerotoship.app";
const timeoutMs = Number(process.env.HARD_LAUNCH_TIMEOUT_MS ?? "15000");
const healthSamples = Number(process.env.HARD_LAUNCH_HEALTH_SAMPLES ?? "5");
const healthIntervalMs = Number(
  process.env.HARD_LAUNCH_HEALTH_INTERVAL_MS ?? "120000",
);

const routes = [
  "/",
  "/for/product-managers",
  "/build",
  "/build/landing-page-with-claude-code",
  "/learn/setup-and-first-build",
  "/tools",
  "/tools/anthropic",
  "/compare",
  "/ask",
  "/dashboard",
  "/learning-path",
  "/build-log",
  "/leaderboard",
  "/api/v1/tools",
  "/api/v1/compare?tools=codex,cursor",
] as const;

const staleCopyPattern =
  /Upgrade to Full Access|Unlock Full Access|founding member|\$99|\$199|Premium Feature|premium modules/i;

type JsonObject = Record<string, unknown>;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url: URL, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "user-agent": "zero-to-ship-hard-launch-certifier/1.0",
        ...init?.headers,
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function readHealth(): Promise<JsonObject> {
  const response = await fetchWithTimeout(new URL("/api/health", baseUrl));
  return (await response.json()) as JsonObject;
}

async function checkHealthSamples() {
  const samples: JsonObject[] = [];

  for (let index = 0; index < healthSamples; index++) {
    const sample = await readHealth();
    samples.push(sample);
    const status = sample.status;
    const checks = sample.checks as JsonObject | undefined;
    const supabase = checks?.supabase as JsonObject | undefined;
    console.log(
      `HEALTH ${index + 1}/${healthSamples} status=${String(status)} supabase=${String(
        supabase?.status,
      )} latency=${String(supabase?.latency_ms ?? "n/a")}ms`,
    );
    if (index < healthSamples - 1) await sleep(healthIntervalMs);
  }

  const failures = samples.filter((sample) => {
    const checks = sample.checks as JsonObject | undefined;
    const supabase = checks?.supabase as JsonObject | undefined;
    return sample.status !== "healthy" || supabase?.status !== "up";
  });

  return { samples, failures };
}

async function checkRoute(route: string) {
  const url = new URL(route, baseUrl);
  const response = await fetchWithTimeout(url, { redirect: "manual" });
  const ok = response.status >= 200 && response.status < 400;
  const contentType = response.headers.get("content-type") ?? "";
  let staleCopy = false;
  let title = "";

  if (contentType.includes("text/html")) {
    const html = await response.text();
    staleCopy = staleCopyPattern.test(html);
    title =
      html
        .match(/<title>([\s\S]*?)<\/title>/)?.[1]
        ?.replace(/\s+/g, " ")
        .trim() ?? "";
  }

  return {
    route,
    status: response.status,
    ok,
    staleCopy,
    title,
  };
}

async function checkRoutes() {
  const results = [];
  for (const route of routes) {
    const result = await checkRoute(route);
    results.push(result);
    console.log(
      `ROUTE ${result.ok ? "PASS" : "FAIL"} ${result.status} ${route}${
        result.staleCopy ? " stale-copy=true" : ""
      }${result.title ? ` title="${result.title}"` : ""}`,
    );
  }
  return results;
}

async function checkCanonicals() {
  const [robots, sitemap] = await Promise.all([
    fetchWithTimeout(new URL("/robots.txt", baseUrl)).then((res) => res.text()),
    fetchWithTimeout(new URL("/sitemap.xml", baseUrl)).then((res) => res.text()),
  ]);

  const canonicalOk =
    robots.includes("Sitemap: https://zerotoship.app/sitemap.xml") &&
    sitemap.includes("<loc>https://zerotoship.app</loc>") &&
    !robots.includes("vercel.app/sitemap.xml") &&
    !sitemap.includes("vercel.app");

  console.log(`CANONICALS ${canonicalOk ? "PASS" : "FAIL"}`);
  return canonicalOk;
}

async function main() {
  console.log(`Hard launch certification target: ${baseUrl}`);

  const health = await checkHealthSamples();
  const routesResult = await checkRoutes();
  const canonicalsOk = await checkCanonicals();

  const failedRoutes = routesResult.filter(
    (result) => !result.ok || result.staleCopy,
  );

  if (health.failures.length > 0 || failedRoutes.length > 0 || !canonicalsOk) {
    console.error("\nHard launch certification failed.");
    console.error(
      JSON.stringify(
        {
          healthFailures: health.failures.length,
          failedRoutes,
          canonicalsOk,
        },
        null,
        2,
      ),
    );
    process.exit(1);
  }

  console.log("\nHard launch certification passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

export {};
