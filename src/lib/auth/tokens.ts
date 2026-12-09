import { createHash, randomBytes } from "node:crypto";

/** A 256-bit random token, safe to put in a cookie or URL. */
export function generateToken() {
  return randomBytes(32).toString("base64url");
}

/** Tokens are stored hashed, so a leaked database can't be used to log in. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
