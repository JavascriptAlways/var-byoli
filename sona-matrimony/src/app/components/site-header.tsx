import Link from "next/link";

type SiteHeaderProps = {
  compact?: boolean;
  actionHref?: string;
  actionText?: string;
};

export default function SiteHeader({
  compact = false,
  actionHref = "/register",
  actionText = "Create your profile",
}: SiteHeaderProps) {
  return (
    <header className={`site-header${compact ? " site-header-compact" : ""}`}>
      <Link className="brand" href="/" aria-label="Sona Matrimony home">
        <span className="brand-mark" aria-hidden="true" />
        <span>Sona Matrimony</span>
      </Link>

      {compact ? (
        <p className="header-prompt">
          {actionHref === "/login" ? "Already a member?" : "New to Sona Matrimony?"}{" "}
          <Link href={actionHref}>{actionText}</Link>
        </p>
      ) : (
        <>
          <nav className="main-nav" aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/#our-community">Our community</Link>
          </nav>
          <div className="header-actions">
            <Link className="sign-in-link" href="/login">Sign in</Link>
            <Link className="button button-small" href="/register">
              Join for free <span aria-hidden="true">→</span>
            </Link>
          </div>
        </>
      )}
    </header>
  );
}
