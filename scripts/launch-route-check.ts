const baseUrl = process.env.LAUNCH_BASE_URL ?? "http://localhost:3000";
const timeoutMs = Number(process.env.LAUNCH_ROUTE_TIMEOUT_MS ?? "15000");

const routes = [
  "/",
  "/about",
  "/tools",
  "/tools/anthropic",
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
  "/api/v1/compare?tools=codex,cursor",
  "/api/v1/pulse",
  "/api/v1/showcase",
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
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "user-agent": "zero-to-ship-launch-check/1.0",
      },
    });

    const ok = response.status >= 200 && response.status < 400;
    if (route === "/api/health" && ok) {
      const health = (await response.json()) as { status?: string };
      const healthOk = health.status === "healthy";

      return {
        route,
        status: response.status,
        ok: healthOk,
        message: healthOk ? "OK" : `Health status ${health.status ?? "unknown"}`,
      };
    }

    return {
      route,
      status: response.status,
      ok,
      message: ok ? "OK" : `${response.status} ${response.statusText}`,
    };
  } catch (error) {
    const message =
      error instanceof Error && error.name === "AbortError"
        ? `Timed out after ${timeoutMs}ms`
        : error instanceof Error
          ? error.message
          : "Unknown fetch error";

    return {
      route,
      status: "ERROR",
      ok: false,
      message,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  const results: RouteResult[] = [];

  for (const route of routes) {
    results.push(await checkRoute(route));
  }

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
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

export {};
