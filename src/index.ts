const MAINTENANCE_PAGE_PATH = "/";
const DEFAULT_RETRY_AFTER_SECONDS = 3600;
// Workers VPC の Bad Upstream エラーのうち、トンネルまたはサーバー停止を示すもの
// https://developers.cloudflare.com/workers-vpc/reference/troubleshooting/#bad-upstream-errors
const UNREACHABLE_ERROR_CODES = [
  "destination_unavailable",
  "connection_refused",
  "connection_timeout",
  "connection_terminated",
] as const;
// リモートバインディング経由では例外ではなく 500 の text/plain 応答として返る
const PROXY_ERROR_PATTERN = /^ProxyError: (\w+)$/;

export default {
  async fetch(request: Request, env: Env) {
    try {
      const response = await env.HOME.fetch(request);
      if (await isUnreachableResponse(response)) {
        await response.body?.cancel();
        return renderUnavailable(request, env);
      }
      return response;
    } catch (error) {
      // 到達不能時はメンテナンスページへフォールバックする
      if (isUnreachableError(error)) {
        return renderUnavailable(request, env);
      }
      throw error;
    }
  },
} satisfies ExportedHandler<Env>;

async function renderUnavailable(request: Request, env: Env): Promise<Response> {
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
}

function isUnreachableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return UNREACHABLE_ERROR_CODES.some((code) => message.includes(code));
}

async function isUnreachableResponse(response: Response): Promise<boolean> {
  if (response.status !== 500 || !response.headers.get("Content-Type")?.startsWith("text/plain")) {
    return false;
  }
  const code = PROXY_ERROR_PATTERN.exec((await response.clone().text()).trim())?.[1];
  return code !== undefined && isUnreachableCode(code);
}

function isUnreachableCode(code: string): boolean {
  return (UNREACHABLE_ERROR_CODES as readonly string[]).includes(code);
}

function parseRetryAfter(value: string | undefined): number {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : DEFAULT_RETRY_AFTER_SECONDS;
}

interface Env {
  HOME: Fetcher;
  ASSETS: Fetcher;
  RETRY_AFTER_SECONDS?: string;
}
