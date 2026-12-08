import type { HomeScheme } from "../config";
import type { OriginHealth } from "../domain/originHealth";
import { VpcProxyErrorClassifier } from "./vpcProxyErrorClassifier";

export type ForwardResult =
  | { readonly kind: "reachable"; readonly response: Response }
  | { readonly kind: "unreachable" };

const UNREACHABLE: ForwardResult = { kind: "unreachable" };

export class HomeOrigin {
  private readonly classifier: VpcProxyErrorClassifier;

  constructor(
    private readonly home: Fetcher,
    private readonly scheme: HomeScheme,
  ) {
    this.classifier = new VpcProxyErrorClassifier(home);
  }

  // 到達不能なら unreachable を返し、それ以外の失敗はそのまま投げる
  async forward(request: Request): Promise<ForwardResult> {
    const upstream = this.toUpstream(request);
    try {
      const response = await this.home.fetch(upstream);
      if (await this.classifier.isUnreachableResponse(upstream, response)) {
        await response.body?.cancel();
        return UNREACHABLE;
      }
      return { kind: "reachable", response };
    } catch (error) {
      // 到達不能時はメンテナンスページへフォールバックする
      if (this.classifier.isUnreachableError(error)) {
        return UNREACHABLE;
      }
      throw error;
    }
  }

  // VPC Service は URL のスキームで接続先ポートを選ぶため、利用者側のスキームではなく設定値に合わせる
  private toUpstream(request: Request): Request {
    const url = new URL(request.url);
    const originalProto = url.protocol.replace(":", "");
    url.protocol = `${this.scheme}:`;

    const upstream = new Request(url, request);
    upstream.headers.set("X-Forwarded-Proto", originalProto);
    return upstream;
  }
}

export class HomeOriginHealth implements OriginHealth {
  constructor(
    private readonly origin: HomeOrigin,
    private readonly probeUrl: URL,
  ) {}

  async isReachable(): Promise<boolean> {
    const result = await this.origin.forward(new Request(this.probeUrl, { method: "HEAD" }));
    if (result.kind === "unreachable") {
      return false;
    }
    await result.response.body?.cancel();
    return true;
  }
}
