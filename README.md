# サーバーが停電等で到達できない場合のページ
https://developers.cloudflare.com/workers-vpc/reference/troubleshooting/#bad-upstream-errors


500かつ
Content-Type が text/plain かつ
エラーメッセージと一致でサーバーダウン判定: サービス自体で50xを返す場合があるため
const UNREACHABLE_ERROR_CODES = [
  "destination_unavailable",
  "connection_refused",
  "connection_timeout",
  "connection_terminated",
] as const;

# ボタンでWebhook通知
連打対策でDOを導入
いい感じに色々やってる


