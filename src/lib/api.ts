import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { getCurrentUser, type SessionUser } from "@/lib/auth/session";
import { fieldErrors } from "@/lib/validation";

export function jsonError(status: number, error: string, fields?: Record<string, string>) {
  return NextResponse.json({ error, ...(fields ? { fields } : {}) }, { status });
}

export const notFound = () => jsonError(404, "Not found.");

/**
 * Wraps an API handler: requires a logged-in user and turns unexpected
 * errors into a clean 500 without leaking details.
 */
export function withUser<C>(
  handler: (req: Request, user: SessionUser, ctx: C) => Promise<Response>,
) {
  return async (req: Request, ctx: C) => {
    try {
      const user = await getCurrentUser();
      if (!user) return jsonError(401, "You're signed out. Log in again to continue.");
      return await handler(req, user, ctx);
    } catch (err) {
      console.error("[api] Unhandled error", err);
      return jsonError(500, "Something went wrong on our side. Try again.");
    }
  };
}

export async function parseBody<T>(req: Request, schema: ZodType<T>) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false as const, response: jsonError(400, "The request body must be JSON.") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields = fieldErrors(parsed.error);
    const first = Object.values(fields)[0] ?? "Invalid request.";
    return { ok: false as const, response: jsonError(400, first, fields) };
  }
  return { ok: true as const, data: parsed.data };
}
