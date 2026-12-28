/** Which deploy this page was built from. "dev" when the host does not expose a commit. */
export const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID || "dev";

/** True when the server runs a different deploy than the one this page came from. Unknown ids never count. */
export const isStale = (baked: string, live: unknown): boolean => typeof live === "string" && live !== "" && live !== "dev" && baked !== "dev" && live !== baked;

/** True when this load follows an update we started: a stored previous id that differs from the running one. */
export const restored = (prev: string | null, baked: string): boolean => !!prev && baked !== "dev" && prev !== baked;

/** Short form of a build id for display. */
export const shortId = (id: string): string => id.slice(0, 7);
