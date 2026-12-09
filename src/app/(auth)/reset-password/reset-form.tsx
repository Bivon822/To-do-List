"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPassword, type FormState } from "@/lib/auth/actions";
import { Field, FormAlert, SubmitButton } from "@/components/form";

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState<FormState, FormData>(resetPassword, {});
  const tokenError = state.errors?.token;

  return (
    <>
      <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.03em]">Choose a new password</h1>
      <p className="mt-2 text-ink-muted">You&apos;ll be logged out on your other devices.</p>

      <form action={action} noValidate className="mt-8 space-y-5">
        {(state.message || tokenError) && (
          <FormAlert>
            {state.message || tokenError}{" "}
            <Link href="/forgot-password" className="underline underline-offset-4">
              Send a new link
            </Link>
          </FormAlert>
        )}
        <input type="hidden" name="token" value={token} />
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          autoFocus
          required
          hint="At least 8 characters."
          error={state.errors?.password}
        />
        <Field
          label="Repeat new password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          error={state.errors?.confirmPassword}
        />
        <SubmitButton pendingText="Saving…">Save new password</SubmitButton>
      </form>
    </>
  );
}
