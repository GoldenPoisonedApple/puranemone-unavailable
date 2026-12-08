export interface OriginHealth {
  isReachable(): Promise<boolean>;
}
