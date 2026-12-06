import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Examples } from "./examples";
import { Playground } from "./Playground";
import { CodeBlock } from "./ui";

const REPO = "https://github.com/shamal-iroshan/react-season-fx";
const NPM = "https://www.npmjs.com/package/react-season-fx";

const prefersReducedMotion =
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function App() {
  // Respect reduced motion by default, but this is a demo site: let people opt in.
  const [showAnyway, setShowAnyway] = useState(false);
  const respectReducedMotion = !showAnyway;

  return (
    <>
      <header className="nav">
        <a className="brand" href="#top">react-season-fx</a>
        <nav>
          <a href="#playground">Playground</a>
          <a href="#examples">Examples</a>
          <a href={`${REPO}#readme`}>Docs</a>
          <a href={NPM}>npm</a>
          <a href={REPO}>GitHub</a>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <h1>Snow, falling leaves, petals &amp; fireflies for React</h1>
          <p className="lead">
            A snow effect for Christmas, autumn leaves, spring petals and summer fireflies, drawn on one transparent
            canvas. Follows the seasons on its own, works with Next.js and SSR, never blocks clicks, about 4&nbsp;KB
            gzipped.
          </p>
          <div className="install">
            <CodeBlock label="bash" code="npm install react-season-fx" />
            <CodeBlock code={`import { SeasonalEffects } from "react-season-fx";\n\n<SeasonalEffects />`} />
          </div>
          {prefersReducedMotion && !showAnyway && (
            <div className="notice">
              Your system asks for reduced motion, so the effects are hidden, just as they would be on a site using
              this package.{" "}
              <button type="button" className="link" onClick={() => setShowAnyway(true)}>
                Show them anyway
              </button>
            </div>
          )}
        </section>

        <Playground respectReducedMotion={respectReducedMotion} />
        <Examples respectReducedMotion={respectReducedMotion} />
      </main>

      <footer className="footer">
        MIT licensed · <a href={REPO}>GitHub</a> · <a href={NPM}>npm</a>
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
