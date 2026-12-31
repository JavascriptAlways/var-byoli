import Link from "next/link";
import SiteHeader from "./components/site-header";

const steps = [
  {
    number: "01",
    title: "Share what matters",
    description:
      "Create a thoughtful profile that reflects your values, your family, and the life you hope to build.",
  },
  {
    number: "02",
    title: "Meet with meaning",
    description:
      "Discover people who are looking for the same kind of connection, with the details that matter to you.",
  },
  {
    number: "03",
    title: "Begin your story",
    description:
      "Take the next step at your own pace, with family by your side and a little more confidence.",
  },
];

export default function Home() {
  return (
    <div className="site-shell">
      <SiteHeader />

      <main>
        <section className="home-hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              A more thoughtful way to meet
            </p>
            <h1 id="hero-title">
              Your story deserves a <em>beautiful</em> beginning.
            </h1>
            <p className="hero-description">
              Meet people who share your values, your hopes, and your vision
              for a life together.
            </p>

            <form className="match-search" action="/register">
              <label>
                I&apos;m looking for
                <select name="lookingFor" defaultValue="Bride">
                  <option>Bride</option>
                  <option>Groom</option>
                  <option>A life partner</option>
                </select>
              </label>
              <label>
                Between ages
                <select name="ageRange" defaultValue="25–35">
                  <option>21–30</option>
                  <option>25–35</option>
                  <option>30–40</option>
                  <option>40+</option>
                </select>
              </label>
              <button className="button button-primary search-button" type="submit">
                Find your person <span aria-hidden="true">→</span>
              </button>
            </form>

            <div className="hero-proof">
              <div className="avatar-stack" aria-hidden="true">
                <span>AS</span>
                <span>RK</span>
                <span>PM</span>
                <span>+</span>
              </div>
              <p>
                <strong>A community built around you.</strong>
                <span>Real people. Intentional connections.</span>
              </p>
            </div>
          </div>

          <div className="hero-art" role="img" aria-label="A couple sharing a joyful moment together">
            <div className="hero-image" />
            <div className="image-caption">
              <span className="caption-heart" aria-hidden="true">♥</span>
              <span>
                <strong>Made for the moments that matter</strong>
                <small>Here&apos;s to finding your person.</small>
              </span>
            </div>
            <div className="hero-sparkle sparkle-one" aria-hidden="true">✳</div>
            <div className="hero-sparkle sparkle-two" aria-hidden="true">✦</div>
          </div>
        </section>

        <section
          className="community-strip"
          id="our-community"
          aria-label="Our community"
        >
          <p>Thoughtful introductions, rooted in what matters</p>
          <div>
            <strong>One connection</strong>
            <span>can change everything</span>
          </div>
          <div>
            <strong>Your values</strong>
            <span>come first, always</span>
          </div>
          <div>
            <strong>Your pace</strong>
            <span>your story, your way</span>
          </div>
        </section>

        <section className="steps-section" id="how-it-works">
          <div className="section-heading">
            <p className="eyebrow">A little less searching, a lot more meaning</p>
            <h2>Good things begin with <em>intention.</em></h2>
          </div>
          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
          <div className="closing-cta">
            <p>Ready to meet someone who just gets you?</p>
            <Link className="button button-outline" href="/register">
              Start your story <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <Link className="brand footer-brand" href="/" aria-label="Sona Matrimony home">
          <span className="brand-mark" aria-hidden="true" />
          <span>Sona Matrimony</span>
        </Link>
        <p>Made for meaningful beginnings.</p>
        <span>© 2026 Sona Matrimony</span>
      </footer>
    </div>
  );
}
