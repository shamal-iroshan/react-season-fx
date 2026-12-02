import type {
  BuiltInEffectName,
  EffectDefinition,
  EffectInput,
  EffectOverrides,
} from "./types";

const TAU = Math.PI * 2;

/** Six-armed snowflake that sways gently as it falls. */
export function snow(overrides: EffectOverrides = {}): EffectDefinition {
  return {
    name: "snow",
    count: 60,
    size: [1, 3],
    speed: [0.3, 0.8],
    opacity: [0.3, 0.9],
    rotationSpeed: [-0.01, 0.01],
    colors: ["#ffffff"],
    ...overrides,
    update(p, f) {
      p.y += p.speed * f.dt;
      p.x += (Math.sin(f.time * 0.01 + p.y * 0.01 + p.phase * TAU) * 0.3 + f.wind) * f.dt;
    },
    draw(ctx, p) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * p.size, Math.sin(angle) * p.size);
      }
      ctx.stroke();
    },
  };
}

/** Autumn leaves that drift sideways and flip as they tumble. */
export function leaves(overrides: EffectOverrides = {}): EffectDefinition {
  return {
    name: "leaves",
    count: 40,
    size: [2, 6],
    speed: [0.5, 2],
    opacity: [0.2, 0.6],
    rotationSpeed: [-0.02, 0.02],
    colors: ["#ff8c00", "#e2621b", "#c0392b", "#d4a017"],
    ...overrides,
    update(p, f) {
      p.y += p.speed * f.dt;
      p.x += (Math.sin(f.time * 0.01 + p.y * 0.005 + p.phase * TAU) * 0.8 + f.wind) * f.dt;
    },
    draw(ctx, p) {
      // Squash the width over time so the leaf looks like it is flipping.
      ctx.scale(Math.max(0.25, Math.abs(Math.cos(p.rotation * 2 + p.phase * TAU))), 1);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha *= 0.6;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.lineTo(p.size, 0);
      ctx.stroke();
    },
  };
}

/** Pink blossom petals that sway widely as they fall. */
export function petals(overrides: EffectOverrides = {}): EffectDefinition {
  return {
    name: "petals",
    count: 35,
    size: [2, 5],
    speed: [0.4, 1.1],
    opacity: [0.15, 0.5],
    rotationSpeed: [-0.01, 0.01],
    colors: ["#ffb6c1", "#ffc0cb", "#f8a5c2"],
    ...overrides,
    update(p, f) {
      p.y += p.speed * f.dt;
      p.x += (Math.sin(f.time * 0.02 + p.y * 0.01 + p.phase * TAU) * 1.2 + f.wind) * f.dt;
    },
    draw(ctx, p) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.6, Math.PI / 4, 0, TAU);
      ctx.fill();
      // Small highlight
      ctx.globalAlpha *= 0.4;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-p.size / 4, -p.size / 4, Math.max(0.5, p.size / 4), 0, TAU);
      ctx.fill();
    },
  };
}

/** Glowing fireflies that wander and pulse instead of falling. */
export function fireflies(overrides: EffectOverrides = {}): EffectDefinition {
  return {
    name: "fireflies",
    count: 30,
    size: [1, 3],
    speed: [0.1, 0.3],
    opacity: [0.2, 0.6],
    rotationSpeed: [0, 0],
    colors: ["#ffffb4"],
    wrap: "wander",
    ...overrides,
    update(p, f) {
      const k = p.speed / 0.2; // keep the original drift at speed 0.2
      p.y += Math.sin(f.time * 0.02 + p.x * 0.01 + p.phase * TAU) * 0.3 * k * f.dt;
      p.x +=
        ((Math.cos(f.time * 0.02 + p.y * 0.01) * 0.5 +
          Math.sin(f.time * 0.03 + p.y * 0.01) * 0.4) *
          k +
          f.wind) *
        f.dt;
      // Pulse brightness; `rotation` doubles as the pulse clock.
      p.rotation += 0.03 * f.dt;
    },
    draw(ctx, p) {
      const pulse = 0.6 + 0.4 * Math.sin(p.rotation + p.phase * TAU);
      const glow = p.size * 3;
      ctx.globalAlpha *= pulse;
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, glow);
      gradient.addColorStop(0, p.color);
      gradient.addColorStop(1, transparentOf(ctx, p.color));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, glow, 0, TAU);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, TAU);
      ctx.fill();
    },
  };
}

const transparentCache = new Map<string, string>();

/**
 * The same color at zero alpha. Fading a gradient to plain `transparent`
 * (black at zero alpha) leaves a dark fringe in some browsers.
 */
function transparentOf(ctx: CanvasRenderingContext2D, color: string): string {
  let out = transparentCache.get(color);
  if (out) return out;
  const prev = ctx.fillStyle;
  ctx.fillStyle = color;
  const normalized = String(ctx.fillStyle); // "#rrggbb" or "rgba(r, g, b, a)"
  ctx.fillStyle = prev;
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(normalized);
  const rgb = /^rgba?\(([^,]+),([^,]+),([^,)]+)/i.exec(normalized);
  if (hex) {
    out = `rgba(${parseInt(hex[1]!, 16)},${parseInt(hex[2]!, 16)},${parseInt(hex[3]!, 16)},0)`;
  } else if (rgb) {
    out = `rgba(${rgb[1]!.trim()},${rgb[2]!.trim()},${rgb[3]!.trim()},0)`;
  } else {
    out = "rgba(0,0,0,0)";
  }
  transparentCache.set(color, out);
  return out;
}

/** Factories for the built-in effects. Call with overrides to customise one. */
export const effects: Record<
  BuiltInEffectName,
  (overrides?: EffectOverrides) => EffectDefinition
> = { snow, leaves, petals, fireflies };

/** Turns an effect name into its definition; passes definitions through. */
export function resolveEffect(input: EffectInput): EffectDefinition {
  if (typeof input !== "string") return input;
  const factory = effects[input];
  if (!factory) {
    throw new Error(
      `react-season-fx: unknown effect "${String(input)}". Use one of ${Object.keys(effects).join(", ")} or pass an EffectDefinition.`,
    );
  }
  return factory();
}
