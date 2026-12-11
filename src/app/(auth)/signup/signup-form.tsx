"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup, type FormState } from "@/lib/auth/actions";
import { Field, FormAlert, SubmitButton } from "@/components/form";

export function SignupForm() {
  const [state, action] = useActionState<FormState, FormData>(signup, {});

  return (
    <>
      <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.03em]">Create your account</h1>
      <p className="mt-2 text-ink-muted">
        Already have one?{" "}
        <Link href="/login" className="font-medium text-accent-text underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>

      <form action={action} noValidate className="mt-8 space-y-5">
        {state.message && <FormAlert>{state.message}</FormAlert>}
        <Field
          label="Name (optional)"
          name="name"
          autoComplete="name"
          autoFocus
          defaultValue={state.values?.name}
          error={state.errors?.name}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state.values?.email}
          error={state.errors?.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters."
          error={state.errors?.password}
        />
        <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
      </form>
    </>
  );
}
