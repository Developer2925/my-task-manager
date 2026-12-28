const prod = process.env.NODE_ENV === "production";

function need(name: string, devDefault?: string): string {
  const v = process.env[name];
  if (v) return v;
  if (!prod && devDefault !== undefined) return devDefault;
  throw new Error(`Missing env ${name}`);
}

export const env = {
  get mongo() {
    return need("MONGODB_URI", "mongodb://127.0.0.1:27017/my-task-manager");
  },
  get appUrl() {
    return need("APP_URL", "http://localhost:3000").replace(/\/$/, "");
  },
  get sessionSecret() {
    return need("SESSION_SECRET", "dev-only-session-secret-change-me-32chars");
  },
  get tokenKey() {
    return need("TOKEN_ENC_KEY", "dev-only-token-key-change-me");
  },
  get googleId() {
    return process.env.GOOGLE_CLIENT_ID ?? "";
  },
  get googleSecret() {
    return process.env.GOOGLE_CLIENT_SECRET ?? "";
  },
  get googleOn() {
    return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  },
  // Alerts: scheduler secret, Brevo email, Web Push keys. All optional; a feature without its keys stays off.
  get cronSecret() {
    return process.env.CRON_SECRET ?? "";
  },
  // Exact-time alerts: QStash token and the two signing keys (current and next, so key rotation never drops a call).
  get qstashToken() {
    return process.env.QSTASH_TOKEN ?? "";
  },
  get qstashUrl() {
    return (process.env.QSTASH_URL ?? "https://qstash.upstash.io").replace(/\/$/, "");
  },
  get qstashKeys() {
    return [process.env.QSTASH_CURRENT_SIGNING_KEY ?? "", process.env.QSTASH_NEXT_SIGNING_KEY ?? ""].filter(Boolean);
  },
  get brevoKey() {
    return process.env.BREVO_API_KEY ?? "";
  },
  get brevoSender() {
    return process.env.BREVO_SENDER_EMAIL ?? "";
  },
  get vapidPublic() {
    return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  },
  get vapidPrivate() {
    return process.env.VAPID_PRIVATE_KEY ?? "";
  },
  get vapidSubject() {
    return process.env.VAPID_SUBJECT ?? "";
  },
  // Dev sign-in exists only outside production, without Google credentials, and on a local URL.
  get devLogin() {
    return !prod && !this.googleOn && /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(this.appUrl);
  },
};
