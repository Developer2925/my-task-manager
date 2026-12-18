import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { readSession } from "@/lib/session";
import { LoginView } from "./LoginView";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  state: "That sign-in link expired. Try again.",
  denied: "Google sign-in was cancelled. Nothing was changed.",
  no_refresh: "Google did not grant offline access. Remove this app from your Google account permissions, then try again.",
  oauth: "Google sign-in failed. Try again in a moment.",
  oauth_db: "Signed in with Google, but the database could not be reached. Check MONGODB_URI and the database network access.",
  oauth_config: "Signed in with Google, but a server setting is missing. Check the environment variables on the server.",
  oauth_google: "Google rejected the sign-in request. Check the client ID, client secret and the redirect URI in Google Cloud.",
  google_not_configured: "Google sign-in is not set up on this server yet.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await readSession()) redirect("/today");
  const { error } = await searchParams;
  return <LoginView googleOn={env.googleOn} devLogin={env.devLogin} error={error ? (ERRORS[error] ?? ERRORS.oauth) : null} />;
}
