import type { AdminNotifier } from "../domain/adminNotifier";
import type { UnreachableReport } from "../domain/unreachableReport";

const EMBED_COLOR = 0x976e03;
const UNKNOWN = "不明";

export class DiscordNotifier implements AdminNotifier {
  constructor(private readonly webhookUrl: string | undefined) {}

  async notify(report: UnreachableReport): Promise<void> {
    if (!this.webhookUrl) {
      throw new Error("DISCORD_WEBHOOK_URL is not configured");
    }

    const response = await fetch(this.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // 意図しない @everyone 等のメンションを防ぐ
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: "サーバー到達不可の報告",
            description: "利用者からサーバーに到達できないとの報告がありました。",
            color: EMBED_COLOR,
            timestamp: report.reportedAt.toISOString(),
            fields: [
              { name: "Cloudflare 拠点", value: report.colo ?? UNKNOWN, inline: true },
              { name: "国", value: report.country ?? UNKNOWN, inline: true },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Discord webhook responded with ${response.status}`);
    }
  }
}
