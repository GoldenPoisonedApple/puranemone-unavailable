import { DurableObject } from "cloudflare:workers";
import { AppConfig } from "../config";
import type { NotificationCooldown } from "../domain/notificationCooldown";
import type { AcquireResult, NotificationGate, Reservation } from "../domain/notificationGate";

const RESERVATION_KEY = "reservation";

interface StoredReservation {
  readonly token: string;
  readonly acquiredAt: number;
}

// 単一インスタンスで運用し、入力ゲートにより読み取りと書き込みの間に別リクエストが割り込まないことを利用する
export class AdminNotificationGate extends DurableObject<Env> implements NotificationGate {
  private readonly cooldown: NotificationCooldown;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.cooldown = AppConfig.fromEnv(env).notifyCooldown;
  }

  async tryAcquire(now: number): Promise<AcquireResult> {
    const stored = await this.ctx.storage.get<StoredReservation>(RESERVATION_KEY);
    const retryAfterSeconds = this.cooldown.remainingSeconds(stored?.acquiredAt, now);
    if (retryAfterSeconds > 0) {
      return { acquired: false, retryAfterSeconds };
    }

    const token = crypto.randomUUID();
    await this.ctx.storage.put<StoredReservation>(RESERVATION_KEY, { token, acquiredAt: now });
    return { acquired: true, reservation: { token, retryAfterSeconds: this.cooldown.seconds } };
  }

  async release(reservation: Reservation): Promise<void> {
    const stored = await this.ctx.storage.get<StoredReservation>(RESERVATION_KEY);
    if (stored?.token === reservation.token) {
      await this.ctx.storage.delete(RESERVATION_KEY);
    }
  }
}
