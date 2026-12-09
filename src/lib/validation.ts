import { z } from "zod";

export const emailSchema = z
  .string({ error: "Enter your email address." })
  .trim()
  .min(1, "Enter your email address.")
  .max(254, "That email address is too long.")
  .pipe(z.email("Enter a valid email address, like name@example.com."))
  .transform((v) => v.toLowerCase());

export const newPasswordSchema = z
  .string({ error: "Enter a password." })
  .min(1, "Enter a password.")
  .min(8, "Use at least 8 characters for your password.")
  .max(128, "Use 128 characters or fewer for your password.");

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .max(80, "Use 80 characters or fewer for your name.")
    .optional()
    .transform((v) => (v ? v : null)),
  email: emailSchema,
  password: newPasswordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ error: "Enter your password." }).min(1, "Enter your password."),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "This reset link is missing its token."),
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Repeat your new password."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "The two passwords don't match.",
  });

export const listNameSchema = z
  .string({ error: "Give the list a name." })
  .trim()
  .min(1, "Give the list a name.")
  .max(80, "Keep list names to 80 characters or fewer.");

export const itemTextSchema = z
  .string({ error: "Write something for the item." })
  .trim()
  .min(1, "Write something for the item.")
  .max(500, "Keep items to 500 characters or fewer.");

export const dueDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in the format YYYY-MM-DD.")
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "That date doesn't exist.")
  .nullable();

export const uuidSchema = z.uuid();

export const createListSchema = z.object({ name: listNameSchema });
export const renameListSchema = z.object({ name: listNameSchema });

export const createItemSchema = z.object({
  text: itemTextSchema,
  dueDate: dueDateSchema.optional(),
  // Used by "Undo" after a delete, to put the item back as it was.
  done: z.boolean().optional(),
  position: z.number().int().min(0).optional(),
});

export const updateItemSchema = z
  .object({
    text: itemTextSchema.optional(),
    done: z.boolean().optional(),
    dueDate: dueDateSchema.optional(),
  })
  .refine((d) => Object.keys(d).length > 0, "Nothing to update.");

export const reorderSchema = z.object({
  orderedIds: z.array(z.uuid()).max(5000),
});

/** Turns a ZodError into { fieldName: firstMessage }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
