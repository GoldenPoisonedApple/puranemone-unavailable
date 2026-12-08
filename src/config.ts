export function parsePositiveSeconds(value: string | undefined, fallback: number): number {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : fallback;
}
