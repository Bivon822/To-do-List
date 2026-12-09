"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { burnPasswordCheck, hashPassword, verifyPassword } from "./password";
import { createSession, destroyAllSessionsForUser, destroySession } from "./session";
import { generateToken, hashToken } from "./tokens";
import { appUrl, sendMail } from "@/lib/mail";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import {
  emailSchema,
  fieldErrors,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validation";

export type FormState = {
  errors?: Record<string, string>;
  message?: string;
  success?: string;
  values?: Record<string, string>;
};

const str = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

/** Only allow redirects to paths inside this app, never to another site. */
function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/lists";
}

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

function isUniqueViolation(err: unknown) {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function signup(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { name: str(fd, "name"), email: str(fd, "email") };
  const parsed = signupSchema.safeParse({ ...values, password: str(fd, "password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const ip = await clientIp();
  if (!rateLimit(`signup:${ip}`, 10, 60 * 60 * 1000).ok) {
    return { message: "Too many sign-up attempts from this network. Try again in an hour.", values };
  }

  const { name, email, password } = parsed.data;
  const db = getDb();
  const existing = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);
  const duplicate = {
    errors: { email: "An account with this email already exists. Log in instead." },
    values,
  };
  if (existing.length) return duplicate;

  let userId: string;
  try {
    const [user] = await db
      .insert(schema.users)
      .values({ name, email, passwordHash: await hashPassword(password) })
      .returning({ id: schema.users.id });
    userId = user.id;
  } catch (err) {
    if (isUniqueViolation(err)) return duplicate;
    throw err;
  }

  await createSession(userId);
  redirect("/lists?welcome=1");
}

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { email: str(fd, "email") };
  const next = safeNext(str(fd, "next"));
  const parsed = loginSchema.safeParse({ email: values.email, password: str(fd, "password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const { email, password } = parsed.data;
  const ip = await clientIp();
  const limitKey = `login:${ip}:${email}`;
  const limit = rateLimit(limitKey, 8, 15 * 60 * 1000);
  if (!limit.ok) {
    const minutes = Math.ceil(limit.retryAfterMs / 60000);
    return {
      message: `Too many failed attempts. Wait ${minutes} minute${minutes === 1 ? "" : "s"} or reset your password.`,
      values,
    };
  }

  const [user] = await getDb()
    .select({ id: schema.users.id, passwordHash: schema.users.passwordHash })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (!user) {
    await burnPasswordCheck(password);
    return { message: "Incorrect email or password.", values };
  }
  if (!(await verifyPassword(password, user.passwordHash))) {
    return { message: "Incorrect email or password.", values };
  }

  resetRateLimit(limitKey);
  await createSession(user.id);
  redirect(next);
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

const RESET_SENT =
  "If an account exists for that email, a reset link is on its way. It works for 1 hour.";

export async function requestPasswordReset(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { email: str(fd, "email") };
  const parsed = emailSchema.safeParse(values.email);
  if (!parsed.success) return { errors: { email: parsed.error.issues[0].message }, values };
  const email = parsed.data;

  const ip = await clientIp();
  if (!rateLimit(`reset:${ip}`, 5, 15 * 60 * 1000).ok || !rateLimit(`reset:${email}`, 3, 15 * 60 * 1000).ok) {
    return { message: "Too many reset requests. Try again in 15 minutes.", values };
  }

  const db = getDb();
  const [user] = await db
    .select({ id: schema.users.id, name: schema.users.name })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  // Same answer whether or not the account exists.
  if (!user) return { success: RESET_SENT };

  const token = generateToken();
  await db.insert(schema.passwordResetTokens).values({
    id: hashToken(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });

  const link = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  const greeting = user.name ? `Hi ${user.name},` : "Hi,";
  try {
    await sendMail({
      to: email,
      subject: "Reset your Tick password",
      text: `${greeting}\n\nUse this link to choose a new password. It works for 1 hour and only once:\n${link}\n\nIf you didn't ask for this, you can ignore this email; your password won't change.`,
      html: `<p>${escapeHtml(greeting)}</p><p>Use the button below to choose a new password. The link works for 1 hour and only once.</p><p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#2B48D4;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Choose a new password</a></p><p style="color:#5B6475;font-size:13px">If you didn't ask for this, you can ignore this email; your password won't change.</p>`,
    });
  } catch (err) {
    console.error("[mail] Failed to send password reset email", err);
    return { message: "We couldn't send the email right now. Try again in a few minutes.", values };
  }

  return { success: RESET_SENT };
}

export async function resetPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: str(fd, "token"),
    password: str(fd, "password"),
    confirmPassword: str(fd, "confirmPassword"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const db = getDb();
  const tokenId = hashToken(parsed.data.token);
  const [row] = await db
    .select({ userId: schema.passwordResetTokens.userId })
    .from(schema.passwordResetTokens)
    .where(
      and(
        eq(schema.passwordResetTokens.id, tokenId),
        isNull(schema.passwordResetTokens.usedAt),
        gt(schema.passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!row) {
    return { message: "This reset link has expired or was already used. Ask for a new one." };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(schema.users)
      .set({ passwordHash: await hashPassword(parsed.data.password) })
      .where(eq(schema.users.id, row.userId));
    // Invalidate every outstanding reset link for this user.
    await tx
      .update(schema.passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(
        and(eq(schema.passwordResetTokens.userId, row.userId), isNull(schema.passwordResetTokens.usedAt)),
      );
  });

  // Sign out everywhere else, then sign in here.
  await destroyAllSessionsForUser(row.userId);
  await createSession(row.userId);
  redirect("/lists?reset=1");
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
