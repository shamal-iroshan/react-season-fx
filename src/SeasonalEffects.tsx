import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createEffectRenderer, type EffectRenderer } from "./engine";
import { resolveEffect } from "./effects";
import { NORTHERN_SEASONS, getScheduledEffect, warnOnce } from "./schedule";
import type { EffectInput, RenderOptions, ScheduleRule } from "./types";

export interface SeasonalEffectsProps extends RenderOptions {
  /**
   * Always show this effect and ignore `schedule`. Pass `"off"` (or `null`)
   * to show nothing. Leave it undefined to follow the schedule.
   */
  effect?: EffectInput | "off" | null;
  /**
   * Which effect to show when. The first matching rule wins; outside every
   * rule nothing is shown. Defaults to `NORTHERN_SEASONS`.
   */
  schedule?: readonly ScheduleRule[];
  /** Pretend today is this date when checking the schedule. Handy for previews and tests. */
  date?: Date;
  /** Opacity of the whole layer, 0–1. Default 1. */
  opacity?: number;
  /**
   * `true` (default): cover the viewport with `position: fixed`.
   * `false`: fill the nearest positioned ancestor with `position: absolute`.
   */
  fullScreen?: boolean;
  /** Default 1. The layer never blocks clicks, whatever its z-index. */
  zIndex?: number;
  /**
   * When true (default), show nothing to people whose system asks for
   * reduced motion. Set false to show the effect anyway, for example after
   * the visitor turned it on themselves.
   */
  respectReducedMotion?: boolean;
  /** Freeze the animation on its current frame. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Called with the active effect's name (or null) whenever it changes. */
  onEffectChange?: (name: string | null) => void;
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.(REDUCED_MOTION).matches,
  );
  useEffect(() => {
    const query = window.matchMedia?.(REDUCED_MOTION);
    if (!query) return;
    const onChange = () => setReduced(query.matches);
    onChange();
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

/** The current time, refreshed every minute so schedules switch over on their own. */
function useNow(fixed: Date | undefined, enabled: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (fixed || !enabled) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, [fixed, enabled]);
  return fixed ?? now;
}

/**
 * A transparent canvas of falling snow, leaves, petals or wandering fireflies.
 *
 * ```tsx
 * <SeasonalEffects />                      // follows the seasons
 * <SeasonalEffects effect="snow" />        // always snow
 * <SeasonalEffects schedule={[{ effect: "snow", from: "12-01", to: "01-06" }]} />
 * ```
 */
export function SeasonalEffects({
  effect,
  schedule = NORTHERN_SEASONS,
  date,
  count,
  speed,
  size,
  colors,
  wind,
  opacity = 1,
  fullScreen = true,
  zIndex = 1,
  respectReducedMotion = true,
  paused = false,
  className,
  style,
  onEffectChange,
}: SeasonalEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<EffectRenderer | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const followsSchedule = effect === undefined;
  const now = useNow(date, followsSchedule);

  const input = followsSchedule
    ? getScheduledEffect(schedule, now)
    : effect === "off"
      ? null
      : effect;
  const definition = useMemo(() => {
    if (input == null) return null;
    try {
      return resolveEffect(input);
    } catch (error) {
      // A decorative layer should never take the page down, e.g. over a typo
      // in a schedule loaded from JSON. Show nothing and say why.
      warnOnce(error instanceof Error ? error.message.replace(/^react-season-fx: /, "") : String(error));
      return null;
    }
  }, [input]);
  const active = respectReducedMotion && reducedMotion ? null : definition;
  const activeName = active?.name ?? null;

  useEffect(() => {
    const renderer = createEffectRenderer(canvasRef.current!);
    rendererRef.current = renderer;
    return () => {
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  // Runs after every render. The renderer only rebuilds particles when the
  // effect's name changes, so inline objects and arrays in props are fine.
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.set(active, { count, speed, size, colors, wind });
    renderer.setPaused(paused);
  });

  const onEffectChangeRef = useRef(onEffectChange);
  onEffectChangeRef.current = onEffectChange;
  useEffect(() => {
    onEffectChangeRef.current?.(activeName);
  }, [activeName]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: fullScreen ? "fixed" : "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        display: "block",
        pointerEvents: "none",
        background: "transparent",
        zIndex,
        opacity,
        ...style,
      }}
    />
  );
}

export default SeasonalEffects;
