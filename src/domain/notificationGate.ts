export interface Reservation {
  readonly token: string;
  readonly retryAfterSeconds: number;
}

export type AcquireResult =
  | { readonly acquired: true; readonly reservation: Reservation }
  | { readonly acquired: false; readonly retryAfterSeconds: number };

// 予約は同時実行に対して原子的でなければならない
export interface NotificationGate {
  tryAcquire(now: number): Promise<AcquireResult>;
  release(reservation: Reservation): Promise<void>;
}
