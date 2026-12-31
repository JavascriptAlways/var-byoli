"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { api, isApiError, sessionApi } from "@/lib/api/client";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type ResetPasswordInput,
} from "@/lib/validation/auth";
import { FormError, FormNotice, PasswordField, TextField } from "./form-fields";

function errorMessage(error: unknown): string | null {
  if (!error) return null;
  if (isApiError(error, 429)) return "Too many attempts. Please wait a minute and try again.";
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function ForgotPasswordForm() {
  const request = useMutation({
    mutationFn: (input: ForgotPasswordInput) =>
      api<{ message: string }>("/auth/forgot-password", { method: "POST", body: input }),
  });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema), mode: "onTouched" });

  if (request.isSuccess) {
    return (
      <div className="auth-form">
        {/* The API answers the same way for unknown emails, so we don't reveal which accounts exist. */}
        <FormNotice>
          If an account uses <strong>{request.variables.email}</strong>, we&apos;ve sent it a reset code. It
          expires in 30 minutes.
        </FormNotice>
        <Link className="button button-primary auth-submit" href="/reset-password">
          I have my code <span aria-hidden="true">→</span>
        </Link>
        <p className="auth-switch">
          Didn&apos;t get it?{" "}
          <button type="button" className="link-button" onClick={() => request.reset()}>
            Try again
          </button>
        </p>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit((v) => request.mutate(v))} noValidate>
      <FormError message={errorMessage(request.error)} />
      <TextField
        label="Email address"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        error={errors.email?.message}
        {...register("email")}
      />
      <button className="button button-primary auth-submit" type="submit" disabled={request.isPending}>
        {request.isPending ? "Sending…" : "Send reset code"}
        <span aria-hidden="true">→</span>
      </button>
      <p className="auth-switch">
        Remembered it? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromLink = searchParams.get("token") ?? "";

  const reset = useMutation({
    mutationFn: async ({ token, newPassword }: ResetPasswordInput) => {
      await api<void>("/auth/reset-password", { method: "POST", body: { token, newPassword } });
      // The API has signed out every device; drop this browser's stale session too.
      await sessionApi<void>("logout").catch(() => undefined);
    },
    onSuccess: () => router.replace("/login?reset=1"),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onTouched",
    defaultValues: { token: tokenFromLink },
  });

  const serverError = isApiError(reset.error, 401)
    ? "This reset code is invalid or has expired. Request a new one."
    : errorMessage(reset.error);

  return (
    <form className="auth-form" onSubmit={handleSubmit((v) => reset.mutate(v))} noValidate>
      <FormError message={serverError} />
      {isApiError(reset.error, 401) && (
        <p className="auth-switch auth-switch-inline">
          <Link href="/forgot-password">Send me a new code</Link>
        </p>
      )}
      {/* A link with ?token= fills this in; otherwise the code is pasted from the email. */}
      {tokenFromLink && !errors.token ? (
        <input type="hidden" {...register("token")} />
      ) : (
        <TextField
          label="Reset code"
          autoComplete="one-time-code"
          spellCheck={false}
          placeholder="Paste the code from your email"
          error={errors.token?.message}
          {...register("token")}
        />
      )}
      <PasswordField
        label="New password"
        autoComplete="new-password"
        placeholder="At least 8 characters, with a letter and a number"
        error={errors.newPassword?.message}
        {...register("newPassword")}
      />
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        placeholder="Type it again"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <button className="button button-primary auth-submit" type="submit" disabled={reset.isPending}>
        {reset.isPending ? "Saving…" : "Set new password"}
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
