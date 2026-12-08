import type { AdminNotifier } from "../domain/adminNotifier";
import type { NotificationCooldown } from "../domain/notificationCooldown";
import type { NotificationGate } from "../domain/notificationGate";
import type { OriginHealth } from "../domain/originHealth";
import type { UnreachableReport } from "../domain/unreachableReport";

export type NotifyResult =
  | { readonly kind: "notified"; readonly retryAfterSeconds: number }
  | { readonly kind: "already_notified"; readonly retryAfterSeconds: number }
  | { readonly kind: "reachable" }
  | { readonly kind: "failed" };

export class NotifyAdministrator {
  constructor(
    private readonly originHealth: OriginHealth,
    private readonly gate: NotificationGate,
    private readonly notifier: AdminNotifier,
    private readonly cooldown: NotificationCooldown,
  ) {}

  // 送信中の同時押下で二重送信しないよう、送信前に予約し失敗時に取り消す
  async execute(report: UnreachableReport): Promise<NotifyResult> {
    // サーバーが正常なときの誤報を防ぎ、クールダウンも消費させない
    if (await this.originHealth.isReachable()) {
      return { kind: "reachable" };
    }

    const acquiredAt = report.reportedAt.getTime();
    const acquisition = await this.gate.tryAcquire(acquiredAt, this.cooldown.seconds);
    if (!acquisition.acquired) {
      return { kind: "already_notified", retryAfterSeconds: acquisition.retryAfterSeconds };
    }

    try {
      await this.notifier.notify(report);
    } catch (error) {
      console.error("Failed to notify administrator", error);
      await this.gate.release(acquiredAt);
      return { kind: "failed" };
    }
    return { kind: "notified", retryAfterSeconds: this.cooldown.seconds };
  }
}
