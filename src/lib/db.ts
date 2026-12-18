import mongoose from "mongoose";
import { env } from "./env";

const g = globalThis as unknown as { _mongo?: Promise<typeof mongoose> };

export function db(): Promise<typeof mongoose> {
  g._mongo ??= mongoose.connect(env.mongo, { serverSelectionTimeoutMS: 5000 });
  return g._mongo;
}
