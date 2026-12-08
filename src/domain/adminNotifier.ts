import type { UnreachableReport } from "./unreachableReport";

export interface AdminNotifier {
  notify(report: UnreachableReport): Promise<void>;
}
