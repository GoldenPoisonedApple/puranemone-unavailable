import { NotifyAdministrator } from "./application/notifyAdministrator";
import { AppConfig } from "./config";
import type { OriginHealth } from "./domain/originHealth";
import { DiscordNotifier } from "./infrastructure/discordNotifier";
import { HomeOrigin, HomeOriginHealth } from "./infrastructure/homeOrigin";
import { handleNotify, type IncomingRequest, NOTIFY_PATH } from "./presentation/notifyHandler";
import { renderUnavailable } from "./presentation/unavailablePage";

export { AdminNotificationGate } from "./infrastructure/adminNotificationGate";

// サイト全体で1つのクールダウンを共有する
const NOTIFICATION_GATE_NAME = "global";
const HEALTH_PROBE_PATH = "/";

export default {
  async fetch(request: IncomingRequest, env: Env) {
    const config = AppConfig.fromEnv(env);
    const url = new URL(request.url);
    const homeOrigin = new HomeOrigin(env.HOME, config.homeScheme);

    if (url.pathname === NOTIFY_PATH) {
      const originHealth = new HomeOriginHealth(homeOrigin, new URL(HEALTH_PROBE_PATH, url));
      return handleNotify(request, createNotifyAdministrator(env, config, originHealth));
    }

    const result = await homeOrigin.forward(request);
    return result.kind === "reachable" ? result.response : renderUnavailable(request, env.ASSETS, config.retryAfterSeconds);
  },
} satisfies ExportedHandler<Env>;

function createNotifyAdministrator(env: Env, config: AppConfig, originHealth: OriginHealth): NotifyAdministrator {
  return new NotifyAdministrator(
    originHealth,
    env.ADMIN_NOTIFICATION_GATE.getByName(NOTIFICATION_GATE_NAME),
    new DiscordNotifier(config.discordWebhookUrl),
  );
}
