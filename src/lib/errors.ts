export class DomainError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "DomainError";
    this.status = status;
  }
}

export function errorMessage(error: unknown): string {
  // Next control flow (redirect/notFound) throws; never turn it into a user-facing message.
  if (typeof error === "object" && error !== null && "digest" in error) {
    const digest = String((error as { digest?: unknown }).digest ?? "");
    if (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_NOT_FOUND")) throw error;
  }
  if (error instanceof DomainError) return error.message;
  if (error instanceof Error && error.message && error.message.length < 140) return error.message;
  return "Terjadi kesalahan. Coba lagi.";
}
