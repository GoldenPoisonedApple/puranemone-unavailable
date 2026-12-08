const MILLISECONDS_PER_SECOND = 1000;

export class NotificationCooldown {
  private constructor(readonly seconds: number) {}

  static ofSeconds(seconds: number): NotificationCooldown {
    if (!Number.isInteger(seconds) || seconds <= 0) {
      throw new RangeError(`Cooldown must be a positive integer: ${seconds}`);
    }
    return new NotificationCooldown(seconds);
  }

  remainingSeconds(lastNotifiedAt: number | undefined, now: number): number {
    if (lastNotifiedAt === undefined) {
      return 0;
    }
    // 同時リクエストでは now が予約時刻より前になりうるため、経過時間を 0 未満にしない
    const elapsedMs = Math.max(0, now - lastNotifiedAt);
    const remainingMs = this.seconds * MILLISECONDS_PER_SECOND - elapsedMs;
    return remainingMs > 0 ? Math.ceil(remainingMs / MILLISECONDS_PER_SECOND) : 0;
  }
}
