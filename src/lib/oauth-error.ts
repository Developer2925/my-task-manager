/** Coarse reason for a failed Google sign-in, safe to show: it names the area to check, never a value. */
export function oauthFailure(e: unknown): "oauth_db" | "oauth_config" | "oauth_google" | "oauth" {
  const m = e instanceof Error ? e.message : "";
  if ((e as { grant?: string } | null)?.grant) return "oauth_google";
  if (/^Missing env/.test(m)) return "oauth_config";
  if (/server selection|ECONN|ENOTFOUND|ETIMEDOUT|mongo|buffering timed out/i.test(m)) return "oauth_db";
  return "oauth";
}
