"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, type FormState } from "@/lib/auth/actions";
import { Field, FormAlert, SubmitButton } from "@/components/form";

export function ForgotForm() {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset, {});

  return (
    <>
      <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.03em]">Reset your password</h1>
      <p className="mt-2 text-ink-muted">
        Enter the email you signed up with and we&apos;ll send you a link to choose a new password.
      </p>

      {state.success ? (
        <div className="mt-8 space-y-6">
          <FormAlert tone="success">{state.success}</FormAlert>
          <Link href="/login" className="inline-block font-medium text-accent-text underline-offset-4 hover:underline">
            Back to log in
          </Link>
        </div>
      ) : (
        <form action={action} noValidate className="mt-8 space-y-5">
          {state.message && <FormAlert>{state.message}</FormAlert>}
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus
            required
            defaultValue={state.values?.email}
            error={state.errors?.email}
          />
          <SubmitButton pendingText="Sending link…">Send reset link</SubmitButton>
          <p className="text-center text-sm">
            <Link href="/login" className="font-medium text-accent-text underline-offset-4 hover:underline">
              Back to log in
            </Link>
          </p>
        </form>
      )}
    </>
  );
}
