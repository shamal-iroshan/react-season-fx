import { useState } from "react";
import { createRoot } from "react-dom/client";
import { SeasonalEffects, type BuiltInEffectName } from "../src";

const EFFECTS: (BuiltInEffectName | "schedule" | "off")[] = ["schedule", "snow", "leaves", "petals", "fireflies", "off"];

function Demo() {
  const [mode, setMode] = useState<(typeof EFFECTS)[number]>(
    () => (new URLSearchParams(location.search).get("effect") as (typeof EFFECTS)[number]) || "schedule",
  );
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [count, setCount] = useState(60);
  const [speed, setSpeed] = useState(1);
  const [size, setSize] = useState(1);
  const [wind, setWind] = useState(0);
  const [active, setActive] = useState<string | null>(null);

  const slider = (label: string, value: number, set: (n: number) => void, min: number, max: number, step: number) => (
    <label>
      {label}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
      <span>{value}</span>
    </label>
  );

  return (
    <main>
      <h1>react-season-fx</h1>
      <p>Active effect: <code>{active ?? "none"}</code></p>
      <fieldset>
        <legend>Effect</legend>
        {EFFECTS.map((e) => (
          <button key={e} aria-pressed={mode === e} onClick={() => setMode(e)}>{e}</button>
        ))}
        {mode === "schedule" && (
          <label>
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        )}
      </fieldset>
      <fieldset>
        <legend>Tuning</legend>
        {slider("Count", count, setCount, 0, 300, 10)}
        {slider("Speed", speed, setSpeed, 0.2, 4, 0.1)}
        {slider("Size", size, setSize, 0.5, 4, 0.1)}
        {slider("Wind", wind, setWind, -3, 3, 0.1)}
      </fieldset>
      <SeasonalEffects
        effect={mode === "schedule" ? undefined : mode}
        date={mode === "schedule" && date ? new Date(`${date}T12:00`) : undefined}
        count={count}
        speed={speed}
        size={size}
        wind={wind}
        respectReducedMotion={false}
        onEffectChange={setActive}
      />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Demo />);
