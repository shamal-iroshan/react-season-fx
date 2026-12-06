# react-season-fx

[![npm version](https://img.shields.io/npm/v/react-season-fx)](https://www.npmjs.com/package/react-season-fx)
[![bundle size](https://img.shields.io/bundlephobia/minzip/react-season-fx)](https://bundlephobia.com/package/react-season-fx)
[![types](https://img.shields.io/npm/types/react-season-fx)](https://www.npmjs.com/package/react-season-fx)
[![license](https://img.shields.io/npm/l/react-season-fx)](https://github.com/shamal-iroshan/react-season-fx/blob/main/LICENSE)

Add a **snow effect**, falling autumn **leaves**, spring blossom **petals** or summer **fireflies** to any React or Next.js site. Everything is drawn on one transparent canvas that never blocks clicks, and it can switch effects with the seasons on its own.

[![react-season-fx: snow, falling leaves, petals and fireflies for React](https://raw.githubusercontent.com/shamal-iroshan/react-season-fx/main/site/og.png)](https://shamal-iroshan.github.io/react-season-fx/)

**[Try the live playground and examples →](https://shamal-iroshan.github.io/react-season-fx/)**

- Follows the seasons out of the box, or shows one effect all the time
- Date-range schedules (`"12-01"` to `"01-06"`, specific dates, hours of the day), for Christmas snow or summer-night fireflies
- Tune count, speed, size, colors and wind, or write your own effect (rain, confetti, …)
- No dependencies, about 4 KB gzipped, works with SSR and the Next.js App Router
- Shows nothing to visitors who ask for reduced motion (you can turn this off)

## Why react-season-fx?

If all you need is snow, a snow-only component such as [react-snowfall](https://www.npmjs.com/package/react-snowfall) works well. react-season-fx is for when you want more than one season:

- **Four built-in effects** (snow, leaves, petals, fireflies), drawn with canvas shapes, so no image assets are needed
- **Scheduling built in**: one `<SeasonalEffects />` shows the right effect for the time of year, in either hemisphere, and switches over on its own
- **Holiday rules**: show heavier snow only from 24 to 26 December, or fireflies only after dark
- **Custom effects** use the same engine: describe the particle ranges, then move and draw one particle
- **Accessible by default**: respects `prefers-reduced-motion`, is hidden from screen readers and never captures clicks

## Install

```bash
npm install react-season-fx
# or: yarn add react-season-fx / pnpm add react-season-fx
```

Requires React 17 or later.

## Quick start

```tsx
import { SeasonalEffects } from "react-season-fx";

export default function App() {
  return (
    <>
      <SeasonalEffects />
      {/* the rest of your app */}
    </>
  );
}
```

With no props it follows the northern-hemisphere seasons:

| Dates          | Effect      |
| -------------- | ----------- |
| 1 Mar – 31 May | `petals`    |
| 1 Jun – 31 Aug | `fireflies` |
| 1 Sep – 30 Nov | `leaves`    |
| 1 Dec – 29 Feb | `snow`      |

In the southern hemisphere, pass `schedule={SOUTHERN_SEASONS}`.

## Show one effect only

```tsx
<SeasonalEffects effect="snow" />
```

`effect` takes `"snow" | "leaves" | "petals" | "fireflies"`, a custom effect, or `"off"`. When you set it, the schedule is ignored.

## Choose when effects show

A schedule is a list of rules. The **first** matching rule wins, and nothing shows on days no rule covers.

```tsx
import { SeasonalEffects, type ScheduleRule } from "react-season-fx";

const schedule: ScheduleRule[] = [
  // Specific rules first
  { effect: "petals", from: "02-14", to: "02-14" },                  // Valentine's Day
  { effect: "fireflies", from: "06-01", to: "08-31", hours: [19, 6] }, // summer nights, 7pm–6am
  // Then broad ones
  { effect: "snow", from: "12-01", to: "01-06" },                     // crosses New Year
];

<SeasonalEffects schedule={schedule} />;
```

How dates work:

- `"MM-DD"` repeats every year. A range may cross New Year (`"12-15"` to `"01-05"`).
- `"YYYY-MM-DD"` or a `Date` means one specific day. A range is one-off only when **both** ends include a year.
- Both ends are inclusive, and dates use the visitor's local time zone.
- `hours: [start, end]` limits the rule to a time of day, from `start` up to (not including) `end`, 0–24. It crosses midnight when `start > end`.
- A rule with an invalid date is skipped, with a warning in the console.

While the page is open, the schedule is checked again every minute, so the effect changes on its own at a boundary. To preview a date, pass `date={new Date("2026-12-25")}`.

## Customise

### Quick tuning (applies to whichever effect is showing)

```tsx
<SeasonalEffects
  count={120}          // number of particles
  speed={1.5}          // speed multiplier
  size={2}             // size multiplier
  colors={["#9ad0ff", "#ffffff"]}
  wind={0.8}           // px per frame; negative blows left
  opacity={0.6}        // opacity of the whole layer
/>
```

Changing these props does not restart the animation: particles keep their positions and adjust.

### Per-effect settings

Every built-in effect is also a function that takes overrides. Use them in `effect` or inside schedule rules:

```tsx
import { SeasonalEffects, effects } from "react-season-fx";

// Dark snow for a light background
<SeasonalEffects effect={effects.snow({ colors: ["#7a8ca8"], count: 100, opacity: [0.4, 0.9] })} />

const schedule = [
  { effect: effects.leaves({ colors: ["#8b4513", "#cd853f"], size: [4, 8] }), from: "10-01", to: "11-15" },
  { effect: effects.snow({ count: 150 }), from: "12-20", to: "12-26" },
];
```

| Override        | Type                  | Meaning                                                       |
| --------------- | --------------------- | ------------------------------------------------------------- |
| `count`         | `number`              | Number of particles                                           |
| `size`          | `[min, max]`          | Size range in px                                              |
| `speed`         | `[min, max]`          | Fall speed range in px per frame at 60fps                     |
| `opacity`       | `[min, max]`          | Opacity range, 0–1                                            |
| `rotationSpeed` | `[min, max]`          | Spin range in radians per frame                               |
| `colors`        | `string[]`            | Any CSS colors; each particle picks one                       |
| `wrap`          | `"fall" \| "wander"`  | Respawn at the top, or wrap around every edge                 |

### Your own effect

Pass an `EffectDefinition`. The engine handles spawning, frame timing, rotation and wrapping. You only move and draw one particle:

```tsx
import { SeasonalEffects, type EffectDefinition } from "react-season-fx";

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
    // ctx is already moved to the particle, rotated, and has globalAlpha set
    ctx.strokeStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, p.size);
    ctx.stroke();
  },
};

<SeasonalEffects effect={rain} />;
```

Particles are rebuilt only when `name` changes, so give every custom effect its own name.

## Props

| Prop                   | Type                                  | Default            | Description                                                                 |
| ---------------------- | ------------------------------------- | ------------------ | --------------------------------------------------------------------------- |
| `effect`               | `EffectInput \| "off" \| null`        | –                  | Always show this effect. Leave it undefined to follow `schedule`.           |
| `schedule`             | `ScheduleRule[]`                      | `NORTHERN_SEASONS` | Which effect to show when                                                   |
| `date`                 | `Date`                                | now                | Date to check the schedule against                                          |
| `count`                | `number`                              | per effect         | Particle count                                                              |
| `speed`                | `number`                              | `1`                | Speed multiplier                                                            |
| `size`                 | `number`                              | `1`                | Size multiplier                                                             |
| `colors`               | `string[]`                            | per effect         | Particle colors                                                             |
| `wind`                 | `number`                              | `0`                | Sideways drift                                                              |
| `opacity`              | `number`                              | `1`                | Opacity of the whole layer                                                  |
| `fullScreen`           | `boolean`                             | `true`             | `true`: fixed over the viewport. `false`: fills the nearest positioned parent |
| `zIndex`               | `number`                              | `1`                | Stacking order. The layer never blocks clicks.                              |
| `respectReducedMotion` | `boolean`                             | `true`             | Show nothing to visitors whose system asks for reduced motion               |
| `paused`               | `boolean`                             | `false`            | Freeze on the current frame                                                 |
| `className`, `style`   |                                       |                    | Passed to the `<canvas>`                                                    |
| `onEffectChange`       | `(name: string \| null) => void`      |                    | Called when the active effect changes                                       |

### Inside one element instead of the whole page

```tsx
<div style={{ position: "relative", height: 300 }}>
  <SeasonalEffects effect="petals" fullScreen={false} />
  <h1>Spring sale</h1>
</div>
```

### Let visitors turn it on

With reduced motion requested, nothing shows by default. If a visitor turns the effect on themselves, respect that choice:

```tsx
const [choice, setChoice] = useState<"snow" | "off" | undefined>();

<SeasonalEffects effect={choice} respectReducedMotion={choice === undefined} />
```

## Other exports

- `effects`, `snow`, `leaves`, `petals`, `fireflies`: built-in effect factories
- `NORTHERN_SEASONS`, `SOUTHERN_SEASONS`: ready-made schedules
- `getScheduledEffect(schedule, date?)`: the effect a schedule picks for a date, without rendering anything
- `isRuleActive(rule, date)`, `parseDateSpec(spec)`: scheduling helpers
- `createEffectRenderer(canvas)`: the framework-independent engine, for use without React

```ts
import { createEffectRenderer, effects } from "react-season-fx";

const renderer = createEffectRenderer(document.querySelector("canvas")!);
renderer.set(effects.snow(), { wind: 0.5 });
// later: renderer.destroy();
```

## Development

```bash
npm install
npm run site        # playground site at http://localhost:8000
npm test            # schedule and engine tests
npm run typecheck
npm run build       # ESM + CJS + type definitions in dist/
```

### Releasing

Releases are published to npm by `.github/workflows/publish.yml` when a version tag is pushed:

```bash
npm version patch        # or minor / major: bumps package.json, commits and tags
git push --follow-tags
```

The workflow checks that the tag matches `package.json`, typechecks, tests and builds, then stages the version on npm with `npm stage publish`. A staged version goes live once a maintainer approves it with 2FA:

```bash
npm stage list react-season-fx
npm stage approve <stage-id>
```

The playground site lives in `site/` and is deployed to GitHub Pages by `.github/workflows/pages.yml` whenever a version tag is pushed, so it matches the release on npm. To redeploy it without a release, run the workflow by hand from the Actions tab.

## License

MIT
