// Public on purpose: the page asks which deploy is live. It returns a short commit id and nothing else.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ id: (process.env.VERCEL_GIT_COMMIT_SHA ?? "dev").slice(0, 12) }, { headers: { "cache-control": "no-store" } });
}
