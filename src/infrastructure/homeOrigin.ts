import type { OriginHealth } from "../domain/originHealth";
import { VpcProxyErrorClassifier } from "./vpcProxyErrorClassifier";

export type ForwardResult =
  | { readonly kind: "reachable"; readonly response: Response }
  | { readonly kind: "unreachable" };

const UNREACHABLE: ForwardResult = { kind: "unreachable" };

export class HomeOrigin {
  private readonly classifier: VpcProxyErrorClassifier;

  constructor(private readonly home: Fetcher) {
    this.classifier = new VpcProxyErrorClassifier(home);
  }

  // 到達不能なら unreachable を返し、それ以外の失敗はそのまま投げる
  async forward(request: Request): Promise<ForwardResult> {
    try {
      const response = await this.home.fetch(request);
      if (await this.classifier.isUnreachableResponse(request, response)) {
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
