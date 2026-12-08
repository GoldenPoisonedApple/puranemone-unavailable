const MAINTENANCE_PAGE_PATH = "/";

export async function renderUnavailable(request: Request, assets: Fetcher, retryAfterSeconds: number): Promise<Response> {
  const page = await assets.fetch(new URL(MAINTENANCE_PAGE_PATH, request.url));

  return new Response(request.method === "HEAD" ? null : page.body, {
    status: 503,
    statusText: "Service Unavailable",
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": String(retryAfterSeconds),
    },
  });
}
