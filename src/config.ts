import { NotificationCooldown } from "./domain/notificationCooldown";

const DEFAULT_RETRY_AFTER_SECONDS = 3600;
const DEFAULT_NOTIFY_COOLDOWN_SECONDS = 600;
const HOME_SCHEMES = ["http", "https"] as const;
const DEFAULT_HOME_SCHEME: HomeScheme = "http";

export type HomeScheme = (typeof HOME_SCHEMES)[number];

export class AppConfig {
  private constructor(
    readonly retryAfterSeconds: number,
    readonly notifyCooldown: NotificationCooldown,
    readonly discordWebhookUrl: string,
    readonly homeScheme: HomeScheme,
  ) {}

  static fromEnv(env: Env): AppConfig {
    return new AppConfig(
      parsePositiveSeconds(env.RETRY_AFTER_SECONDS, DEFAULT_RETRY_AFTER_SECONDS),
      NotificationCooldown.ofSeconds(parsePositiveSeconds(env.NOTIFY_COOLDOWN_SECONDS, DEFAULT_NOTIFY_COOLDOWN_SECONDS)),
      env.DISCORD_WEBHOOK_URL,
      parseHomeScheme(env.HOME_SCHEME),
    );
  }
}

function parsePositiveSeconds(value: string | undefined, fallback: number): number {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : fallback;
}

function parseHomeScheme(value: string | undefined): HomeScheme {
  return (HOME_SCHEMES as readonly string[]).includes(value ?? "") ? (value as HomeScheme) : DEFAULT_HOME_SCHEME;
}
