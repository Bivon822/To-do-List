import { describe, expect, it } from "vitest";
import {
  createItemSchema,
  dueDateSchema,
  listNameSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  updateItemSchema,
} from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { generateToken, hashToken } from "@/lib/auth/tokens";

describe("signup validation", () => {
  it("normalises email and accepts a valid signup", () => {
    const r = signupSchema.parse({ email: "  Ann@Example.COM ", password: "longenough" });
    expect(r.email).toBe("ann@example.com");
    expect(r.name).toBeNull();
  });

  it("explains empty fields", () => {
    const r = signupSchema.safeParse({ email: "", password: "" });
    expect(r.success).toBe(false);
    const messages = r.error!.issues.map((i) => i.message);
    expect(messages).toContain("Enter your email address.");
    expect(messages).toContain("Enter a password.");
  });

  it("rejects short passwords and bad emails", () => {
    const r = signupSchema.safeParse({ email: "nope", password: "short" });
    expect(r.success).toBe(false);
    const messages = r.error!.issues.map((i) => i.message).join(" ");
    expect(messages).toMatch(/valid email/);
    expect(messages).toMatch(/at least 8/);
  });
});

describe("other schemas", () => {
  it("requires a password to log in", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });

  it("requires matching passwords on reset", () => {
    const r = resetPasswordSchema.safeParse({ token: "t", password: "abcdefgh", confirmPassword: "abcdefgx" });
    expect(r.success).toBe(false);
    expect(r.error!.issues[0].path).toEqual(["confirmPassword"]);
  });

  it("trims list names and rejects blank ones", () => {
    expect(listNameSchema.parse("  Groceries ")).toBe("Groceries");
    expect(listNameSchema.safeParse("   ").success).toBe(false);
    expect(listNameSchema.safeParse("x".repeat(81)).success).toBe(false);
  });

  it("validates due dates", () => {
    expect(dueDateSchema.parse("2026-12-24")).toBe("2026-12-24");
    expect(dueDateSchema.parse(null)).toBeNull();
    expect(dueDateSchema.safeParse("24/12/2026").success).toBe(false);
    expect(dueDateSchema.safeParse("2026-13-45").success).toBe(false);
  });

  it("validates items and empty updates", () => {
    expect(createItemSchema.safeParse({ text: "" }).success).toBe(false);
    expect(updateItemSchema.safeParse({}).success).toBe(false);
    expect(updateItemSchema.parse({ done: true })).toEqual({ done: true });
  });
});

describe("password and token helpers", () => {
  it("never stores the plain password", async () => {
    const hash = await hashPassword("correct horse");
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("wrong horse", hash)).toBe(false);
  });

  it("generates unique tokens and hashes them deterministically", () => {
    const a = generateToken();
    const b = generateToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(hashToken(a)).toBe(hashToken(a));
    expect(hashToken(a)).not.toBe(a);
  });
});
