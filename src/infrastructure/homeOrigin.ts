import type { OriginHealth } from "../domain/originHealth";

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

export class HomeOrigin {
  constructor(private readonly home: Fetcher) {}

  // 到達不能なら null を返し、それ以外の失敗はそのまま投げる
  async forward(request: Request): Promise<Response | null> {
    try {
      const response = await this.home.fetch(request);
      if (await this.isUnreachableResponse(request, response)) {
        await response.body?.cancel();
        return null;
      }
      return response;
    } catch (error) {
      // 到達不能時はメンテナンスページへフォールバックする
      if (isUnreachableError(error)) {
        return null;
      }
      throw error;
    }
  }

  private async isUnreachableResponse(request: Request, response: Response): Promise<boolean> {
    if (!isProxyErrorCandidate(response)) {
      return false;
    }
    // HEAD の応答には本文がなく ProxyError を読み取れないため、同じ URL への GET で判定し直す
    const source = request.method === "HEAD" ? await this.home.fetch(request.url) : response.clone();
    const code = PROXY_ERROR_PATTERN.exec((await source.text()).trim())?.[1];
    return code !== undefined && isUnreachableCode(code);
  }
}

export class HomeOriginHealth implements OriginHealth {
  constructor(
    private readonly origin: HomeOrigin,
    private readonly probeUrl: URL,
  ) {}

  async isReachable(): Promise<boolean> {
    const response = await this.origin.forward(new Request(this.probeUrl, { method: "HEAD" }));
    if (response === null) {
      return false;
    }
    await response.body?.cancel();
    return true;
  }
}

function isUnreachableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return UNREACHABLE_ERROR_CODES.some((code) => message.includes(code));
}

function isProxyErrorCandidate(response: Response): boolean {
  return response.status === 500 && response.headers.get("Content-Type")?.startsWith("text/plain") === true;
}

function isUnreachableCode(code: string): boolean {
  return (UNREACHABLE_ERROR_CODES as readonly string[]).includes(code);
}
