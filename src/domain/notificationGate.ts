export type AcquireResult =
  | { readonly acquired: true }
  | { readonly acquired: false; readonly retryAfterSeconds: number };

// 予約は同時実行に対して原子的でなければならない
export interface NotificationGate {
  tryAcquire(now: number, cooldownSeconds: number): Promise<AcquireResult>;
  release(acquiredAt: number): Promise<void>;
}
