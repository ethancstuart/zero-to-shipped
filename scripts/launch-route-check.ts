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

async function main() {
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
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
