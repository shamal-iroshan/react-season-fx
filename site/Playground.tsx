import { useState } from "react";
import {
  NORTHERN_SEASONS,
  SOUTHERN_SEASONS,
  SeasonalEffects,
  effects,
  getScheduledEffect,
  type BuiltInEffectName,
} from "../src";
import { CodeBlock, Group, Segmented, Slider } from "./ui";

type Mode = "seasons" | BuiltInEffectName | "off";
type Hemisphere = "northern" | "southern";
type Placement = "page" | "box";

const MODES: { value: Mode; label: string }[] = [
  { value: "seasons", label: "Follow the seasons" },
  { value: "snow", label: "Snow" },
  { value: "leaves", label: "Leaves" },
  { value: "petals", label: "Petals" },
  { value: "fireflies", label: "Fireflies" },
  { value: "off", label: "Off" },
];

const pad = (n: number) => String(n).padStart(2, "0");
const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const initialMode = (): Mode => {
  const fromUrl = new URLSearchParams(location.search).get("effect");
  return MODES.some((m) => m.value === fromUrl) ? (fromUrl as Mode) : "seasons";
};

export function Playground({ respectReducedMotion }: { respectReducedMotion: boolean }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [hemisphere, setHemisphere] = useState<Hemisphere>("northern");
  const [date, setDate] = useState(todayString);
  const [count, setCount] = useState<number | undefined>(undefined);
  const [speed, setSpeed] = useState(1);
  const [size, setSize] = useState(1);
  const [wind, setWind] = useState(0);
  const [opacity, setOpacity] = useState(1);
  const [colors, setColors] = useState<string[] | null>(null);
  const [placement, setPlacement] = useState<Placement>("page");
  const [paused, setPaused] = useState(false);

  const schedule = hemisphere === "southern" ? SOUTHERN_SEASONS : NORTHERN_SEASONS;
  const previewDate = date ? new Date(`${date}T12:00`) : new Date();
  const scheduled = getScheduledEffect(schedule, previewDate);
  const showing: BuiltInEffectName | null =
    mode === "seasons" ? (typeof scheduled === "string" ? scheduled : null) : mode === "off" ? null : mode;
  const defaults = showing ? effects[showing]() : null;
  const shownColors = colors ?? [...(defaults?.colors ?? [])];

  const reset = () => {
    setCount(undefined);
    setSpeed(1);
    setSize(1);
    setWind(0);
    setOpacity(1);
    setColors(null);
    setPaused(false);
  };

  const effectProps = {
    effect: mode === "seasons" ? undefined : mode,
    schedule,
    date: mode === "seasons" ? previewDate : undefined,
    count,
    speed,
    size,
    wind,
    opacity,
    colors: colors ?? undefined,
    paused,
    respectReducedMotion,
  };

  const code = buildCode({ mode, hemisphere, count, speed, size, wind, opacity, colors, placement, paused });

  return (
    <section id="playground" className="section">
      <h2>Playground</h2>
      <p className="lead">
        Change the settings and watch the page update. The code on the right is exactly what to paste into your app.
      </p>
      <div className="playground">
        <div className="panel controls">
          <Group title="Effect">
            <Segmented value={mode} options={MODES} onChange={setMode} />
            {mode === "seasons" && (
              <div className="seasons">
                <Segmented
                  value={hemisphere}
                  options={[
                    { value: "northern", label: "Northern hemisphere" },
                    { value: "southern", label: "Southern hemisphere" },
                  ]}
                  onChange={setHemisphere}
                />
                <label className="field">
                  <span>Preview date</span>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </label>
                <p className="hint">
                  On this date it shows <code>{showing ?? "nothing"}</code>. The date is only for previewing; on
                  your site the schedule uses the visitor's current date.
                </p>
              </div>
            )}
          </Group>

          <Group title="Tuning">
            <Slider
              label="Count"
              min={0}
              max={300}
              step={5}
              value={count ?? defaults?.count ?? 60}
              display={count === undefined ? `${defaults?.count ?? "–"} (default)` : String(count)}
              onChange={setCount}
            />
            <Slider label="Speed" min={0.2} max={4} step={0.1} value={speed} display={`${speed}×`} onChange={setSpeed} />
            <Slider label="Size" min={0.5} max={4} step={0.1} value={size} display={`${size}×`} onChange={setSize} />
            <Slider label="Wind" min={-3} max={3} step={0.1} value={wind} onChange={setWind} />
            <Slider label="Opacity" min={0} max={1} step={0.05} value={opacity} onChange={setOpacity} />
          </Group>

          <Group title="Colors">
            <div className="swatches">
              {shownColors.map((c, i) => (
                <span key={i} className="swatch">
                  <input
                    type="color"
                    value={c}
                    aria-label={`Color ${i + 1}`}
                    onChange={(e) => {
                      const next = [...shownColors];
                      next[i] = e.target.value;
                      setColors(next);
                    }}
                  />
                  {shownColors.length > 1 && (
                    <button
                      type="button"
                      className="remove"
                      aria-label={`Remove color ${i + 1}`}
                      onClick={() => setColors(shownColors.filter((_, j) => j !== i))}
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
              <button type="button" className="add" onClick={() => setColors([...shownColors, "#ffffff"])}>
                + Add
              </button>
            </div>
            <p className="hint">
              {colors ? (
                <button type="button" className="link" onClick={() => setColors(null)}>
                  Use the effect's own colors
                </button>
              ) : (
                "Using the effect's own colors. Edit one to override them."
              )}
            </p>
          </Group>

          <Group title="Display">
            <Segmented
              value={placement}
              options={[
                { value: "page", label: "Whole page" },
                { value: "box", label: "Inside a box" },
              ]}
              onChange={setPlacement}
            />
            <div className="row">
              <label className="check">
                <input type="checkbox" checked={paused} onChange={(e) => setPaused(e.target.checked)} />
                Paused
              </label>
              <button type="button" className="ghost" onClick={reset}>
                Reset settings
              </button>
            </div>
          </Group>
        </div>

        <div className="output">
          {placement === "box" && (
            <div className="preview-box">
              <SeasonalEffects {...effectProps} fullScreen={false} />
              <span>Your content here</span>
            </div>
          )}
          <CodeBlock code={code} />
        </div>
      </div>

      {placement === "page" && <SeasonalEffects {...effectProps} zIndex={0} />}
    </section>
  );
}

function buildCode(s: {
  mode: Mode;
  hemisphere: Hemisphere;
  count?: number;
  speed: number;
  size: number;
  wind: number;
  opacity: number;
  colors: string[] | null;
  placement: Placement;
  paused: boolean;
}): string {
  const imports = ["SeasonalEffects"];
  const props: string[] = [];
  if (s.mode !== "seasons") props.push(`effect="${s.mode}"`);
  else if (s.hemisphere === "southern") {
    imports.push("SOUTHERN_SEASONS");
    props.push("schedule={SOUTHERN_SEASONS}");
  }
  if (s.count !== undefined) props.push(`count={${s.count}}`);
  if (s.speed !== 1) props.push(`speed={${s.speed}}`);
  if (s.size !== 1) props.push(`size={${s.size}}`);
  if (s.wind !== 0) props.push(`wind={${s.wind}}`);
  if (s.colors) props.push(`colors={[${s.colors.map((c) => `"${c}"`).join(", ")}]}`);
  if (s.opacity !== 1) props.push(`opacity={${s.opacity}}`);
  if (s.placement === "box") props.push("fullScreen={false}");
  if (s.paused) props.push("paused");

  const tag = props.length
    ? ["<SeasonalEffects", ...props.map((p) => `  ${p}`), "/>"]
    : ["<SeasonalEffects />"];
  const inner =
    s.placement === "box"
      ? ['<div style={{ position: "relative", height: 320 }}>', ...tag.map((l) => `  ${l}`), "  {/* your content */}", "</div>"]
      : ["<>", ...tag.map((l) => `  ${l}`), "  {/* the rest of your app */}", "</>"];

  return [
    `import { ${imports.join(", ")} } from "react-season-fx";`,
    "",
    "export default function App() {",
    "  return (",
    ...inner.map((l) => `    ${l}`),
    "  );",
    "}",
    "",
  ].join("\n");
}
