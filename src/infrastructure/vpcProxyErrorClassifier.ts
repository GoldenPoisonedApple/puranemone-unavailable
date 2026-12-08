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

// 本番 (例外) とリモートバインディング (500 応答) の両方の失敗形式を解釈する
export class VpcProxyErrorClassifier {
  constructor(private readonly home: Fetcher) {}

  isUnreachableError(error: unknown): boolean {
    const message = error instanceof Error ? error.message : String(error);
    return UNREACHABLE_ERROR_CODES.some((code) => message.includes(code));
  }

  async isUnreachableResponse(request: Request, response: Response): Promise<boolean> {
    if (!isProxyErrorCandidate(response)) {
      return false;
    }
    // HEAD の応答には本文がなく ProxyError を読み取れないため、同じ URL への GET で判定し直す
    const source = request.method === "HEAD" ? await this.home.fetch(request.url) : response.clone();
    const code = PROXY_ERROR_PATTERN.exec((await source.text()).trim())?.[1];
    return code !== undefined && isUnreachableCode(code);
  }
}

function isProxyErrorCandidate(response: Response): boolean {
  return response.status === 500 && response.headers.get("Content-Type")?.startsWith("text/plain") === true;
}

function isUnreachableCode(code: string): boolean {
  return (UNREACHABLE_ERROR_CODES as readonly string[]).includes(code);
}
