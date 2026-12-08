import { NotificationCooldown } from "./domain/notificationCooldown";

const DEFAULT_RETRY_AFTER_SECONDS = 3600;
const DEFAULT_NOTIFY_COOLDOWN_SECONDS = 600;

export class AppConfig {
  private constructor(
    readonly retryAfterSeconds: number,
    readonly notifyCooldown: NotificationCooldown,
    readonly discordWebhookUrl: string,
  ) {}

  static fromEnv(env: Env): AppConfig {
    return new AppConfig(
      parsePositiveSeconds(env.RETRY_AFTER_SECONDS, DEFAULT_RETRY_AFTER_SECONDS),
      NotificationCooldown.ofSeconds(parsePositiveSeconds(env.NOTIFY_COOLDOWN_SECONDS, DEFAULT_NOTIFY_COOLDOWN_SECONDS)),
      env.DISCORD_WEBHOOK_URL,
    );
  }
}

function parsePositiveSeconds(value: string | undefined, fallback: number): number {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : fallback;
}
