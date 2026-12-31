import type { Metadata } from "next";
import AuthPage from "../components/auth-page";
import { ForgotPasswordForm } from "../components/password-forms";

export const metadata: Metadata = { title: "Forgot password | Sona Matrimony" };

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      eyebrow="It happens to everyone"
      title={
        <>
          Forgot your <em>password?</em>
        </>
      }
      intro="Enter the email you signed up with and we'll send you a code to set a new one."
      headerAction={{ href: "/register", text: "Create an account" }}
      backLink={{ href: "/login", text: "Back to sign in" }}
      aside={{
        ornament: "“",
        quote: "Every good story has a pause or two. Yours is about to continue.",
        caption: "We'll have you back in a moment",
      }}
    >
      <ForgotPasswordForm />
    </AuthPage>
  );
}
