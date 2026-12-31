"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isApiError } from "@/lib/api/client";
import { useLogin, useRegister } from "@/lib/auth/hooks";
import {
  loginSchema,
  registerSchema,
  safeNextPath,
  type LoginInput,
  type RegisterInput,
  type RegisterOutput,
} from "@/lib/validation/auth";
import { FormError, FormNotice, PasswordField, TextField } from "./form-fields";

type AuthFormProps = {
  mode: "login" | "register";
};

export default function AuthForm({ mode }: AuthFormProps) {
  return mode === "login" ? <LoginForm /> : <RegisterForm />;
}

function rateLimitMessage(error: unknown): string | null {
  if (!isApiError(error, 429)) return null;
  return error.retryAfter
    ? `Too many attempts. Please try again in ${error.retryAfter} seconds.`
    : "Too many attempts. Please wait a minute and try again.";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const expired = searchParams.get("expired") === "1";
  const reset = searchParams.get("reset") === "1";
  const login = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), mode: "onTouched" });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, { onSuccess: () => router.replace(next) }),
  );

  const serverError = (() => {
    const error = login.error;
    if (!error) return null;
    if (isApiError(error, 401)) return "That email and password don't match. Please try again.";
    if (isApiError(error, 403)) return "This account has been suspended. Please contact support.";
    return rateLimitMessage(error) ?? error.message;
  })();

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      {expired && !login.isError && <FormNotice>Your session ended. Please sign in again.</FormNotice>}
      {reset && !login.isError && <FormNotice>Your password has been changed. Sign in with the new one.</FormNotice>}
      <FormError message={serverError} />

      <TextField
        label="Email address"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        error={errors.email?.message}
        {...register("email")}
      />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
        error={errors.password?.message}
        labelAside={
          <Link className="field-link" href="/forgot-password">
            Forgot password?
          </Link>
        }
        {...register("password")}
      />

      <button className="button button-primary auth-submit" type="submit" disabled={login.isPending}>
        {login.isPending ? "Signing in…" : "Sign in"}
        <span aria-hidden="true">→</span>
      </button>
      <p className="auth-switch">
        New to Sona Matrimony? <Link href="/register">Create a profile</Link>
      </p>
    </form>
  );
}

function RegisterForm() {
  const router = useRouter();
  const signUp = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput, unknown, RegisterOutput>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: { phone: "" },
  });

  const onSubmit = handleSubmit((values) =>
    // The profile (name, family, preferences…) is created in the next step.
    signUp.mutate(values, { onSuccess: () => router.replace("/dashboard") }),
  );

  const serverError = (() => {
    const error = signUp.error;
    if (!error) return null;
    if (isApiError(error, 409)) return "An account with this email or phone number already exists.";
    return rateLimitMessage(error) ?? error.message;
  })();

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <FormError message={serverError} />
      {isApiError(signUp.error, 409) && (
        <p className="auth-switch auth-switch-inline">
          <Link href="/login">Sign in instead</Link> or{" "}
          <Link href="/forgot-password">reset your password</Link>.
        </p>
      )}

      <TextField
        label="Email address"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        label="Mobile number (optional)"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="+91 98765 43210"
        hint="Include the country code. Shared only with people you connect with."
        error={errors.phone?.message}
        {...register("phone")}
      />
      <PasswordField
        label="Password"
        autoComplete="new-password"
        placeholder="At least 8 characters, with a letter and a number"
        error={errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Type it again"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <div>
        <label className="consent-field">
          <input type="checkbox" aria-invalid={errors.consent ? true : undefined} {...register("consent")} />
          <span>
            I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.
          </span>
        </label>
        {errors.consent && <p className="field-error">{errors.consent.message}</p>}
      </div>

      <button className="button button-primary auth-submit" type="submit" disabled={signUp.isPending}>
        {signUp.isPending ? "Creating your account…" : "Create my free account"}
        <span aria-hidden="true">→</span>
      </button>
      <p className="auth-switch">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}
