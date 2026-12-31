import Link from "next/link";
import type { ReactNode } from "react";
import SiteHeader from "./site-header";

type AuthPageProps = {
  eyebrow: string;
  title: ReactNode;
  intro: string;
  /** Header prompt on the right, e.g. "Create an account" → /register. */
  headerAction: { href: string; text: string };
  aside: { ornament: string; quote: string; caption: string; variant?: "login" | "register" };
  backLink?: { href: string; text: string };
  layoutClassName?: string;
  children: ReactNode;
};

/** The two-panel layout shared by sign in, register and password recovery. */
export default function AuthPage({
  eyebrow,
  title,
  intro,
  headerAction,
  aside,
  backLink = { href: "/", text: "Back to home" },
  layoutClassName,
  children,
}: AuthPageProps) {
  return (
    <div className="site-shell auth-shell">
      <SiteHeader compact actionHref={headerAction.href} actionText={headerAction.text} />
      <main className={`auth-layout${layoutClassName ? ` ${layoutClassName}` : ""}`}>
        <section className="auth-card" aria-labelledby="auth-title">
          <Link className="back-link" href={backLink.href}>
            <span aria-hidden="true">←</span> {backLink.text}
          </Link>
          <p className="eyebrow">{eyebrow}</p>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-intro">{intro}</p>
          {children}
        </section>
        <aside className={`auth-aside ${aside.variant ?? "login"}-aside`}>
          <div className="auth-aside-content">
            <span className="aside-ornament" aria-hidden="true">
              {aside.ornament}
            </span>
            <blockquote>{aside.quote}</blockquote>
            <p>{aside.caption}</p>
          </div>
        </aside>
      </main>
      <footer className="auth-footer">
        <span>© 2026 Sona Matrimony</span>
        <span>Made for meaningful beginnings.</span>
      </footer>
    </div>
  );
}

/** Placeholder with the form's footprint while search params resolve. */
export function AuthFormFallback() {
  return <div className="auth-form auth-form-loading" aria-busy="true" />;
}
