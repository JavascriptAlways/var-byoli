import type { Metadata } from "next";
import AuthForm from "../components/auth-form";
import AuthPage from "../components/auth-page";

export const metadata: Metadata = { title: "Create your account | Sona Matrimony" };

export default function RegisterPage() {
  return (
    <AuthPage
      eyebrow="Your next chapter starts here"
      title={
        <>
          Begin with <em>you.</em>
        </>
      }
      intro="Create your account first. Next, you'll build a profile and make space for a connection that feels right."
      headerAction={{ href: "/login", text: "Sign in" }}
      layoutClassName="register-layout"
      aside={{
        ornament: "✳",
        quote: "Your values. Your people. Your kind of forever.",
        caption: "Thoughtful introductions, at your own pace.",
        variant: "register",
      }}
    >
      <AuthForm mode="register" />
    </AuthPage>
  );
}
