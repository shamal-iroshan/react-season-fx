import { useRef, useState, type ReactNode } from "react";
import { SeasonalEffects, effects, type EffectDefinition, type ScheduleRule } from "../src";
import { CodeBlock, useInView } from "./ui";

/** Props every demo gets: pause while off screen, and the page's reduced-motion choice. */
interface DemoProps {
  paused: boolean;
  respectReducedMotion: boolean;
}

interface Example {
  id: string;
  title: string;
  description: ReactNode;
  /** Light background, for effects meant for light pages. */
  light?: boolean;
  code: string;
  Demo: (props: DemoProps) => ReactNode;
}

// The demos run inside a card, so each one adds `fullScreen={false}`. In your
// app you would usually leave that out to cover the whole page.

const christmas: ScheduleRule[] = [
  { effect: effects.snow({ count: 120 }), from: "12-24", to: "12-26" },
  { effect: "snow", from: "12-01", to: "01-06" },
];

const rain: EffectDefinition = {
  name: "rain",
  count: 120,
  size: [8, 16],
  speed: [6, 10],
  opacity: [0.2, 0.5],
  colors: ["#a4c8ff"],
  update(p, f) {
    p.y += p.speed * f.dt;
    p.x += f.wind * f.dt;
  },
  draw(ctx, p) {
    ctx.strokeStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, p.size);
    ctx.stroke();
  },
};

const confetti: EffectDefinition = {
  name: "confetti",
  count: 90,
  size: [4, 8],
  speed: [1, 2.5],
  opacity: [0.8, 1],
  rotationSpeed: [-0.1, 0.1],
  colors: ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93"],
  update(p, f) {
    p.y += p.speed * f.dt;
    p.x += (Math.sin(f.time * 0.05 + p.phase * 6.28) * 0.6 + f.wind) * f.dt;
  },
  draw(ctx, p) {
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
  },
};

const thisYear = new Date().getFullYear();

function SnowToggle({ paused }: DemoProps) {
  const [on, setOn] = useState(false);
  return (
    <>
      <button type="button" className="demo-button" onClick={() => setOn(!on)}>
        {on ? "Stop the snow" : "Let it snow"}
      </button>
      <SeasonalEffects
        effect={on ? "snow" : "off"}
        respectReducedMotion={!on}
        fullScreen={false}
        paused={paused}
      />
    </>
  );
}

export const EXAMPLES: Example[] = [
  {
    id: "christmas",
    title: "Christmas schedule",
    description: (
      <>
        Snow through December into the first week of January, heavier over Christmas. The first matching rule wins,
        so the specific rule comes first. Previewed here on 25 December.
      </>
    ),
    code: `import { SeasonalEffects, effects, type ScheduleRule } from "react-season-fx";

const christmas: ScheduleRule[] = [
  { effect: effects.snow({ count: 120 }), from: "12-24", to: "12-26" },
  { effect: "snow", from: "12-01", to: "01-06" }, // crosses New Year
];

<SeasonalEffects schedule={christmas} />`,
    Demo: (p) => (
      <SeasonalEffects schedule={christmas} date={new Date(thisYear, 11, 25)} fullScreen={false} {...p} />
    ),
  },
  {
    id: "dark-snow",
    title: "Snow on a light page",
    light: true,
    description: <>White snow disappears on a white background. Override the colors and opacity of the built-in effect.</>,
    code: `import { SeasonalEffects, effects } from "react-season-fx";

<SeasonalEffects
  effect={effects.snow({ colors: ["#7a8ca8"], count: 100, opacity: [0.4, 0.9] })}
/>`,
    Demo: (p) => (
      <SeasonalEffects
        effect={effects.snow({ colors: ["#7a8ca8"], count: 100, opacity: [0.4, 0.9] })}
        fullScreen={false}
        {...p}
      />
    ),
  },
  {
    id: "autumn-wind",
    title: "Windy autumn",
    description: <>Leaves in your own colors, blown to the right and falling a little faster.</>,
    code: `<SeasonalEffects
  effect="leaves"
  colors={["#8b4513", "#cd853f", "#d2691e"]}
  wind={1.5}
  speed={1.3}
/>`,
    Demo: (p) => (
      <SeasonalEffects
        effect="leaves"
        colors={["#8b4513", "#cd853f", "#d2691e"]}
        wind={1.5}
        speed={1.3}
        fullScreen={false}
        {...p}
      />
    ),
  },
  {
    id: "spring-banner",
    title: "Petals in a hero banner",
    description: (
      <>
        Set <code>fullScreen={"{false}"}</code> to fill only the nearest positioned parent instead of the whole page.
      </>
    ),
    code: `<header style={{ position: "relative", height: 300 }}>
  <SeasonalEffects effect="petals" fullScreen={false} count={70} />
  <h1>Spring sale</h1>
</header>`,
    Demo: (p) => (
      <>
        <SeasonalEffects effect="petals" fullScreen={false} count={70} {...p} />
        <strong className="demo-title">Spring sale</strong>
      </>
    ),
  },
  {
    id: "summer-nights",
    title: "Summer nights only",
    description: (
      <>
        Fireflies in summer, but only from 7pm to 6am. <code>hours</code> crosses midnight when start is later than
        end. Previewed here at 10pm.
      </>
    ),
    code: `const schedule: ScheduleRule[] = [
  { effect: "fireflies", from: "06-01", to: "08-31", hours: [19, 6] },
];

<SeasonalEffects schedule={schedule} />`,
    Demo: (p) => (
      <SeasonalEffects
        schedule={[{ effect: "fireflies", from: "06-01", to: "08-31", hours: [19, 6] }]}
        date={new Date(thisYear, 6, 15, 22)}
        fullScreen={false}
        {...p}
      />
    ),
  },
  {
    id: "toggle",
    title: "Let visitors turn it on",
    description: (
      <>
        A button that starts the effect. Once a visitor asks for it, it shows even if their system prefers reduced
        motion.
      </>
    ),
    code: `function SnowToggle() {
  const [on, setOn] = useState(false);
  return (
    <>
      <button onClick={() => setOn(!on)}>{on ? "Stop the snow" : "Let it snow"}</button>
      <SeasonalEffects effect={on ? "snow" : "off"} respectReducedMotion={!on} />
    </>
  );
}`,
    Demo: SnowToggle,
  },
  {
    id: "rain",
    title: "Custom effect: rain",
    description: (
      <>
        Write your own effect: describe the ranges, then move and draw one particle. The engine handles spawning,
        timing and wrapping.
      </>
    ),
    code: `import { SeasonalEffects, type EffectDefinition } from "react-season-fx";

const rain: EffectDefinition = {
  name: "rain",
  count: 120,
  size: [8, 16],
  speed: [6, 10],
  opacity: [0.2, 0.5],
  colors: ["#a4c8ff"],
  update(p, f) {
    p.y += p.speed * f.dt;
    p.x += f.wind * f.dt;
  },
  draw(ctx, p) {
    ctx.strokeStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, p.size);
    ctx.stroke();
  },
};

<SeasonalEffects effect={rain} wind={-0.5} />`,
    Demo: (p) => <SeasonalEffects effect={rain} wind={-0.5} fullScreen={false} {...p} />,
  },
  {
    id: "confetti",
    title: "Custom effect: confetti",
    description: <>Spinning paper strips for a launch or a birthday. Rotation comes from the engine.</>,
    code: `const confetti: EffectDefinition = {
  name: "confetti",
  count: 90,
  size: [4, 8],
  speed: [1, 2.5],
  opacity: [0.8, 1],
  rotationSpeed: [-0.1, 0.1],
  colors: ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93"],
  update(p, f) {
    p.y += p.speed * f.dt;
    p.x += (Math.sin(f.time * 0.05 + p.phase * 6.28) * 0.6 + f.wind) * f.dt;
  },
  draw(ctx, p) {
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
  },
};

<SeasonalEffects effect={confetti} />`,
    Demo: (p) => <SeasonalEffects effect={confetti} fullScreen={false} {...p} />,
  },
];

function ExampleCard({ example, respectReducedMotion }: { example: Example; respectReducedMotion: boolean }) {
  const previewRef = useRef<HTMLDivElement>(null);
  const inView = useInView(previewRef);
  const { Demo } = example;
  return (
    <article className="card" id={example.id}>
      <div ref={previewRef} className={`preview${example.light ? " light" : ""}`}>
        <Demo paused={!inView} respectReducedMotion={respectReducedMotion} />
      </div>
      <div className="card-body">
        <h3>{example.title}</h3>
        <p>{example.description}</p>
        <details>
          <summary>Show code</summary>
          <CodeBlock code={example.code} />
        </details>
      </div>
    </article>
  );
}

export function Examples({ respectReducedMotion }: { respectReducedMotion: boolean }) {
  return (
    <section id="examples" className="section">
      <h2>Examples</h2>
      <p className="lead">Common setups you can copy. Demos pause while they are off screen.</p>
      <div className="cards">
        {EXAMPLES.map((e) => (
          <ExampleCard key={e.id} example={e} respectReducedMotion={respectReducedMotion} />
        ))}
      </div>
    </section>
  );
}
