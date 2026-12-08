import { DurableObject } from "cloudflare:workers";
import { NotificationCooldown } from "../domain/notificationCooldown";
import type { AcquireResult, NotificationGate } from "../domain/notificationGate";
import type { Env } from "../env";

const LAST_NOTIFIED_AT_KEY = "lastNotifiedAt";

// 単一インスタンスで運用し、入力ゲートにより読み取りと書き込みの間に別リクエストが割り込まないことを利用する
export class AdminNotificationGate extends DurableObject<Env> implements NotificationGate {
  async tryAcquire(now: number, cooldownSeconds: number): Promise<AcquireResult> {
    const lastNotifiedAt = await this.ctx.storage.get<number>(LAST_NOTIFIED_AT_KEY);
    const retryAfterSeconds = NotificationCooldown.ofSeconds(cooldownSeconds).remainingSeconds(lastNotifiedAt, now);
    if (retryAfterSeconds > 0) {
      return { acquired: false, retryAfterSeconds };
    }
    await this.ctx.storage.put(LAST_NOTIFIED_AT_KEY, now);
    return { acquired: true };
  }

  async release(acquiredAt: number): Promise<void> {
    const lastNotifiedAt = await this.ctx.storage.get<number>(LAST_NOTIFIED_AT_KEY);
    if (lastNotifiedAt === acquiredAt) {
      await this.ctx.storage.delete(LAST_NOTIFIED_AT_KEY);
    }
  }
}
