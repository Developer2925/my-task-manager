/** 302 with mutable headers. `Response.redirect()` returns immutable headers, so a later Set-Cookie throws. */
export const redirectTo = (url: string) => new Response(null, { status: 302, headers: { location: url } });
