import { NotifyAdministrator } from "./application/notifyAdministrator";
import { NotificationCooldown } from "./domain/notificationCooldown";
import { parsePositiveSeconds } from "./config";
import { DiscordNotifier } from "./infrastructure/discordNotifier";
import type { OriginHealth } from "./domain/originHealth";
import { HomeOrigin, HomeOriginHealth } from "./infrastructure/homeOrigin";
import { handleNotify, NOTIFY_PATH } from "./presentation/notifyHandler";
import { renderUnavailable } from "./presentation/unavailablePage";

export { AdminNotificationGate } from "./infrastructure/adminNotificationGate";

const DEFAULT_RETRY_AFTER_SECONDS = 3600;
const DEFAULT_NOTIFY_COOLDOWN_SECONDS = 600;
// サイト全体で1つのクールダウンを共有する
const NOTIFICATION_GATE_NAME = "global";
const HEALTH_PROBE_PATH = "/";

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    const homeOrigin = new HomeOrigin(env.HOME);
    if (url.pathname === NOTIFY_PATH) {
      return handleNotify(request, createNotifyAdministrator(env, new HomeOriginHealth(homeOrigin, new URL(HEALTH_PROBE_PATH, url))));
    }

    const response = await homeOrigin.forward(request);
    return response ?? renderUnavailable(request, env.ASSETS, parsePositiveSeconds(env.RETRY_AFTER_SECONDS, DEFAULT_RETRY_AFTER_SECONDS));
  },
} satisfies ExportedHandler<Env>;

function createNotifyAdministrator(env: Env, originHealth: OriginHealth): NotifyAdministrator {
  return new NotifyAdministrator(
    originHealth,
    env.ADMIN_NOTIFICATION_GATE.getByName(NOTIFICATION_GATE_NAME),
    new DiscordNotifier(env.DISCORD_WEBHOOK_URL),
    NotificationCooldown.ofSeconds(parsePositiveSeconds(env.NOTIFY_COOLDOWN_SECONDS, DEFAULT_NOTIFY_COOLDOWN_SECONDS)),
  );
}
