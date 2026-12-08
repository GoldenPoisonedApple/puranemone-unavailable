const MAINTENANCE_PAGE_PATH = "/";
const DEFAULT_RETRY_AFTER_SECONDS = 3600;

export default {
  async fetch(request: Request, env: Env) {
    const page = await env.ASSETS.fetch(new URL(MAINTENANCE_PAGE_PATH, request.url));

    return new Response(request.method === "HEAD" ? null : page.body, {
      status: 503,
      statusText: "Service Unavailable",
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": String(parseRetryAfter(env.RETRY_AFTER_SECONDS)),
      },
    });
  },
} satisfies ExportedHandler<Env>;

function parseRetryAfter(value: string | undefined): number {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : DEFAULT_RETRY_AFTER_SECONDS;
}

interface Env {
  ASSETS: Fetcher;
  RETRY_AFTER_SECONDS?: string;
}
