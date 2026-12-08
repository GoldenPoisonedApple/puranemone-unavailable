import type { NotifyAdministrator, NotifyResult } from "../application/notifyAdministrator";
import type { UnreachableReport } from "../domain/unreachableReport";

export const NOTIFY_PATH = "/__unavailable-api/notify";

export type IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

export async function handleNotify(request: IncomingRequest, useCase: NotifyAdministrator): Promise<Response> {
  if (request.method !== "POST") {
    return json(405, { status: "method_not_allowed" }, { Allow: "POST" });
  }
  // 他サイトからの送信を拒否する
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return json(403, { status: "forbidden" });
  }

  return toResponse(await useCase.execute(toReport(request)));
}

function toReport(request: IncomingRequest): UnreachableReport {
  return { reportedAt: new Date(), colo: request.cf?.colo, country: request.cf?.country ?? undefined };
}

function toResponse(result: NotifyResult): Response {
  switch (result.kind) {
    case "notified":
      return json(202, { status: result.kind, retryAfterSeconds: result.retryAfterSeconds });
    case "already_notified":
      return json(
        429,
        { status: result.kind, retryAfterSeconds: result.retryAfterSeconds },
        { "Retry-After": String(result.retryAfterSeconds) },
      );
    case "reachable":
      return json(409, { status: result.kind });
    case "failed":
      return json(502, { status: result.kind });
  }
}

function json(status: number, body: object, headers: Record<string, string> = {}): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}
