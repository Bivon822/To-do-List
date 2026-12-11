"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, type FormState } from "@/lib/auth/actions";
import { Field, FormAlert, SubmitButton } from "@/components/form";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, {});

  return (
    <>
      <h1 className="text-[34px] font-bold leading-tight tracking-[-0.03em]">Log In to Your Lists</h1>
      <p className="mt-2 text-ink-muted">Pick up where you left off, on any device.</p>

      <form action={action} noValidate className="mt-8 space-y-5">
        {state.message && <FormAlert>{state.message}</FormAlert>}
        <input type="hidden" name="next" value={next} />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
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
            <Link
              href="/forgot-password"
              className="text-[13px] font-medium text-accent-text underline underline-offset-4 hover:no-underline"
            >
              Forgot password?
            </Link>
          }
        />
        <div className="pt-1">
          <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
        </div>
      </form>

      <p className="mt-6 border-t border-line pt-6 text-center text-ink-muted">
        New to Tick?{" "}
        <Link href="/signup" className="font-semibold text-accent-text underline underline-offset-4 hover:no-underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
