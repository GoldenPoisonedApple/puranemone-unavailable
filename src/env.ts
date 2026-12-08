import type { AdminNotificationGate } from "./infrastructure/adminNotificationGate";

export interface Env {
  HOME: Fetcher;
  ASSETS: Fetcher;
  ADMIN_NOTIFICATION_GATE: DurableObjectNamespace<AdminNotificationGate>;
  DISCORD_WEBHOOK_URL?: string;
  RETRY_AFTER_SECONDS?: string;
  NOTIFY_COOLDOWN_SECONDS?: string;
}

export function parsePositiveSeconds(value: string | undefined, fallback: number): number {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : fallback;
}
