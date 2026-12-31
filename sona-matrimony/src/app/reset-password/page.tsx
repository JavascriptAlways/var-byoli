import type { Metadata } from "next";
import { Suspense } from "react";
import AuthPage, { AuthFormFallback } from "../components/auth-page";
import { ResetPasswordForm } from "../components/password-forms";

export const metadata: Metadata = { title: "Set a new password | Sona Matrimony" };

export default function ResetPasswordPage() {
  return (
    <AuthPage
      eyebrow="Almost there"
      title={
        <>
          Choose a new <em>password.</em>
        </>
      }
      intro="For your security, you'll be signed out on every device and can sign in again straight away."
      headerAction={{ href: "/login", text: "Sign in" }}
      backLink={{ href: "/login", text: "Back to sign in" }}
      aside={{
        ornament: "✳",
        quote: "Fresh starts are a kind of beginning too.",
        caption: "Your account, kept safe",
        variant: "register",
      }}
    >
      {/* The form reads ?token=, so it renders behind Suspense. */}
      <Suspense fallback={<AuthFormFallback />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthPage>
  );
}
