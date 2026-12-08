import { NotifyAdministrator } from "./application/notifyAdministrator";
import { NotificationCooldown } from "./domain/notificationCooldown";
import { type Env, parsePositiveSeconds } from "./env";
import { DiscordNotifier } from "./infrastructure/discordNotifier";
import { HomeOrigin } from "./infrastructure/homeOrigin";
import { handleNotify, NOTIFY_PATH } from "./presentation/notifyHandler";
import { renderUnavailable } from "./presentation/unavailablePage";

export { AdminNotificationGate } from "./infrastructure/adminNotificationGate";

const DEFAULT_RETRY_AFTER_SECONDS = 3600;
const DEFAULT_NOTIFY_COOLDOWN_SECONDS = 600;
// サイト全体で1つのクールダウンを共有する
const NOTIFICATION_GATE_NAME = "global";

export default {
  async fetch(request: Request, env: Env) {
    if (new URL(request.url).pathname === NOTIFY_PATH) {
      return handleNotify(request, createNotifyAdministrator(env));
    }

    const response = await new HomeOrigin(env.HOME).forward(request);
    return response ?? renderUnavailable(request, env.ASSETS, parsePositiveSeconds(env.RETRY_AFTER_SECONDS, DEFAULT_RETRY_AFTER_SECONDS));
  },
} satisfies ExportedHandler<Env>;

function createNotifyAdministrator(env: Env): NotifyAdministrator {
  return new NotifyAdministrator(
    env.ADMIN_NOTIFICATION_GATE.getByName(NOTIFICATION_GATE_NAME),
    new DiscordNotifier(env.DISCORD_WEBHOOK_URL),
    NotificationCooldown.ofSeconds(parsePositiveSeconds(env.NOTIFY_COOLDOWN_SECONDS, DEFAULT_NOTIFY_COOLDOWN_SECONDS)),
  );
}
