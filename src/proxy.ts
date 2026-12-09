import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check only: if there is no session cookie at all, send the visitor
 * to the login page before rendering anything. The real check (is the session
 * valid and unexpired?) happens on the server for every page and API call.
 */
export function proxy(req: NextRequest) {
  if (!req.cookies.get("session")?.value) {
    const url = new URL("/login", req.url);
    const next = req.nextUrl.pathname + req.nextUrl.search;
    if (next !== "/lists") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/lists/:path*"] };
