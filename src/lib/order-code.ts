/** `A1` -> `A1`, `Take Away` -> `TA`, empty -> `TA`. */
export function tablePrefix(code: string | null | undefined): string {
  const normalized = (code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return normalized.slice(0, 4) || "TA";
}

export function formatOrderCode(prefix: string, sequence: number): string {
  const safe = Math.max(1, Math.trunc(sequence));
  return `${tablePrefix(prefix)}-${String(safe).padStart(3, "0")}`;
}

/** Jakarta calendar day key, e.g. `2026-12-13`. */
export function jakartaDayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function jakartaDayRange(date: Date): { start: Date; end: Date } {
  const key = jakartaDayKey(date);
  // Jakarta is a fixed UTC+7 offset with no DST.
  const start = new Date(`${key}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

/** Runs `attempt` with sequences n, n+1, ... until it stops throwing or the budget ends. */
export async function withSequenceRetry<T>(
  startSequence: number,
  attempt: (sequence: number) => Promise<T>,
  budget = 5,
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < budget; i++) {
    try {
      return await attempt(startSequence + i);
    } catch (error) {
      lastError = error;
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw lastError;
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}
