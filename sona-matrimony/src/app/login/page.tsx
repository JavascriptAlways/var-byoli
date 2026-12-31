import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "../components/auth-form";
import AuthPage, { AuthFormFallback } from "../components/auth-page";

export const metadata: Metadata = { title: "Sign in | Sona Matrimony" };

export default function LoginPage() {
  return (
    <AuthPage
      eyebrow="Good to have you back"
      title={
        <>
          Welcome <em>back.</em>
        </>
      }
      intro="Sign in to pick up where your story left off."
      headerAction={{ href: "/register", text: "Create an account" }}
      aside={{
        ornament: "“",
        quote: "The best relationships begin when you can show up as yourself.",
        caption: "A little reminder from the Sona Matrimony community",
      }}
    >
      {/* The form reads ?next= and ?expired=, so it renders behind Suspense. */}
      <Suspense fallback={<AuthFormFallback />}>
        <AuthForm mode="login" />
      </Suspense>
    </AuthPage>
  );
}
