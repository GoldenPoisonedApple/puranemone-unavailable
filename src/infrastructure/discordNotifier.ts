import type { AdminNotifier } from "../domain/adminNotifier";
import type { UnreachableReport } from "../domain/unreachableReport";

const EMBED_COLOR = 0x976e03;
const UNKNOWN = "不明";
// 応答が返らないと失敗と判定できず、予約を取り消せないまま利用者を待たせ続ける
const WEBHOOK_TIMEOUT_MS = 5000;

export class DiscordNotifier implements AdminNotifier {
  constructor(private readonly webhookUrl: string) {}

  async notify(report: UnreachableReport): Promise<void> {
    if (!this.webhookUrl) {
      throw new Error("DISCORD_WEBHOOK_URL is not configured");
    }

    const response = await fetch(this.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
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
