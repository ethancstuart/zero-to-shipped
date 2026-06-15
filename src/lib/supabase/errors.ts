export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return "Unknown error";
}

export function isSupabaseTransientError(error: unknown): boolean {
  const message = getErrorMessage(error);
  return /522: Connection timed out|Cloudflare|Connection timed out|timed out after|fetch failed|network error|<!DOCTYPE html>/i.test(
    message,
  );
}

export function formatSupabaseError(error: unknown): string {
  const message = getErrorMessage(error);
  if (/<!DOCTYPE html>|522: Connection timed out|Cloudflare/i.test(message)) {
    return "Supabase upstream returned Cloudflare 522 Connection timed out";
  }
  return message;
}
