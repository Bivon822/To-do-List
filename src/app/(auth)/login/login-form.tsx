"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, type FormState } from "@/lib/auth/actions";
import { Field, FormAlert, SubmitButton } from "@/components/form";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, {});

  return (
    <>
      <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.03em]">Log in to your lists</h1>
      <p className="mt-2 text-ink-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-accent underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>

      <form action={action} noValidate className="mt-8 space-y-5">
        {state.message && <FormAlert>{state.message}</FormAlert>}
        <input type="hidden" name="next" value={next} />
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
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={state.errors?.password}
          trailingLabel={
            <Link href="/forgot-password" className="text-[13px] font-medium text-accent underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          }
        />
        <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      </form>
    </>
  );
}
