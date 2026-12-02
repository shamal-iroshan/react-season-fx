/** A `[min, max]` range. Each particle picks a random value inside it. */
export type Range = readonly [min: number, max: number];

/** Names of the effects that ship with the package. */
export type BuiltInEffectName = "snow" | "leaves" | "petals" | "fireflies";

/** One particle. Positions and sizes are in CSS pixels. */
export interface Particle {
  x: number;
  y: number;
  /** Radius-like size, already scaled by the `size` multiplier. */
  size: number;
  /** Base speed in px per frame at 60fps, already scaled by the `speed` multiplier. */
  speed: number;
  /** 0–1, applied through `ctx.globalAlpha` before `draw` is called. */
  opacity: number;
  rotation: number;
  /** Radians per frame at 60fps. */
  rotationSpeed: number;
  /** A CSS color picked from the effect's `colors`. */
  color: string;
  /** A random 0–1 value fixed for the particle's lifetime; use it to desync motion. */
  phase: number;
  /** Random 0–1 seeds the engine uses to derive the values above. */
  readonly seeds: Readonly<{
    size: number;
    speed: number;
    opacity: number;
    rotation: number;
    color: number;
  }>;
}

/** Passed to an effect's `update` each frame. */
export interface FrameInfo {
  /** Frames elapsed since start, at 60fps. Grows by `dt` each frame. */
  time: number;
  /** Frame-rate correction: 1 at 60fps, 0.5 at 120fps, capped at 3. Multiply motion by it. */
  dt: number;
  /** Extra horizontal drift in px per frame (the `wind` option). */
  wind: number;
  width: number;
  height: number;
}

/**
 * A complete effect. Use one of the built-in factories in `effects`, or write
 * your own and pass it to `effect` or to a schedule rule.
 */
export interface EffectDefinition {
  /**
   * Identifies the effect. When the active effect's name changes, the
   * particles are rebuilt; otherwise they keep their positions.
   */
  name: string;
  count: number;
  size: Range;
  speed: Range;
  opacity: Range;
  rotationSpeed?: Range;
  colors: readonly string[];
  /**
   * What happens when a particle leaves the screen. `"fall"` (default)
   * respawns it at the top; `"wander"` wraps it around every edge, for
   * particles that drift rather than fall.
   */
  wrap?: "fall" | "wander";
  /** Move one particle. Mutate it in place. */
  update(particle: Particle, frame: FrameInfo): void;
  /**
   * Draw one particle. The context is already translated to the particle,
   * rotated by `particle.rotation`, and has `globalAlpha` set to its opacity.
   */
  draw(ctx: CanvasRenderingContext2D, particle: Particle): void;
}

/** A built-in effect name or a full definition. */
export type EffectInput = BuiltInEffectName | EffectDefinition;

/** Overrides you can pass to a built-in effect factory, e.g. `effects.snow({ count: 120 })`. */
export type EffectOverrides = Partial<
  Pick<
    EffectDefinition,
    "count" | "size" | "speed" | "opacity" | "rotationSpeed" | "colors" | "wrap"
  >
>;

/**
 * A calendar date. Use `"MM-DD"` for a date that repeats every year, or
 * `"YYYY-MM-DD"` / a `Date` for one specific day.
 */
export type DateSpec = string | Date;

/** Shows `effect` between `from` and `to` (both inclusive). */
export interface ScheduleRule {
  effect: EffectInput;
  /** Start date. `"12-01"` repeats yearly; `"2026-12-01"` happens once. */
  from: DateSpec;
  /** End date, inclusive. A yearly range may cross New Year: `from: "12-15", to: "01-05"`. */
  to: DateSpec;
  /**
   * Optional hours of the day, `[startHour, endHour)` in local time, 0–24.
   * Crosses midnight when start > end: `[19, 6]` means 7pm to 6am.
   */
  hours?: Range;
}

/** Live tuning applied on top of the active effect. */
export interface RenderOptions {
  /** Replaces the effect's particle count. */
  count?: number;
  /** Multiplies particle speed. Default 1. */
  speed?: number;
  /** Multiplies particle size. Default 1. */
  size?: number;
  /** Replaces the effect's colors. */
  colors?: readonly string[];
  /** Horizontal drift in px per frame at 60fps. Negative blows left. Default 0. */
  wind?: number;
}
