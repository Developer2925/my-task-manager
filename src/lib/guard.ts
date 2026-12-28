import { z } from "zod";
import { Types } from "mongoose";
import { db } from "./db";
import { readSession } from "./session";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** CSRF: a mutating request must come from this app's own origin and carry JSON. */
export function checkOrigin(req: Request): void {
  if (!MUTATING.has(req.method)) return;
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let ok = false;
  try {
    ok = !!origin && !!host && new URL(origin).host === host;
  } catch {}
  if (!ok) throw new HttpError(403, "Bad origin");
  const ct = req.headers.get("content-type") ?? "";
  const hasBody = req.headers.get("content-length") !== "0" && req.body !== null;
  if (hasBody && !ct.startsWith("application/json")) throw new HttpError(415, "JSON only");
}

export const oid = (s: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(s) || String(new Types.ObjectId(s)) !== s) throw new HttpError(400, "Bad id");
  return new Types.ObjectId(s);
};

export async function body<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
  const r = schema.safeParse(raw);
  if (!r.success) throw new HttpError(400, r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  return r.data;
}

type Handler<P> = (req: Request, c: { uid: Types.ObjectId; params: P }) => Promise<unknown>;

/** Wraps a route: origin check, auth, DB connect, error mapping. `external` skips the origin check for server-to-server calls; such a route must verify its own secret or signature. */
export function route<P = Record<string, never>>(fn: Handler<P>, opts: { auth?: boolean; external?: boolean } = {}) {
  return async (req: Request, ctx: { params: Promise<P> }): Promise<Response> => {
    try {
      if (!opts.external) checkOrigin(req);
      let uid = new Types.ObjectId();
      if (opts.auth !== false) {
        const s = await readSession();
        if (!s) throw new HttpError(401, "Sign in required");
        uid = oid(s);
      }
      await db();
      const out = await fn(req, { uid, params: await ctx.params });
      return out instanceof Response ? out : Response.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: "Server error" }, { status: 500 });
    }
  };
}
