import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createEffectRenderer } from "../src/engine";
import { effects } from "../src/effects";

// Minimal stand-ins for the browser APIs the engine touches. The 2D context
// records every translate() so tests can read particle positions from a draw.
function setup(initial: { width: number; height: number }) {
  const rect = { ...initial };
  const translates: Array<[number, number]> = [];
  const ctx = new Proxy(
    {
      translate: (x: number, y: number) => translates.push([x, y]),
      createRadialGradient: () => ({ addColorStop() {} }),
      fillStyle: "#000000",
    } as Record<string, unknown>,
    { get: (t, k: string) => (k in t ? t[k] : () => {}), set: (t, k: string, v) => ((t[k] = v), true) },
  );
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ width: rect.width, height: rect.height }),
  } as unknown as HTMLCanvasElement;

  let resizeCallback: () => void = () => {};
  vi.stubGlobal("window", { devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(cb: () => void) {
        resizeCallback = cb;
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());

  return {
    canvas,
    translates,
    resizeTo(width: number, height: number) {
      rect.width = width;
      rect.height = height;
      resizeCallback();
    },
  };
}

beforeEach(() => vi.spyOn(Math, "random").mockImplementation(() => 0.5));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("createEffectRenderer", () => {
  it("draws the first frame when paused right after set()", () => {
    // The component calls set() then setPaused() on mount.
    const env = setup({ width: 200, height: 100 });
    const renderer = createEffectRenderer(env.canvas);
    renderer.set(effects.snow({ count: 5 }));
    renderer.setPaused(true);
    expect(env.translates).toHaveLength(5);
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it("scatters particles spawned while the canvas had no size", () => {
    const env = setup({ width: 0, height: 0 });
    const renderer = createEffectRenderer(env.canvas);
    renderer.set(effects.fireflies({ count: 3 }));
    renderer.setPaused(true);
    expect(env.translates.every(([x, y]) => x === 0 && y === 0)).toBe(true);

    env.translates.length = 0;
    env.resizeTo(400, 200); // paused, so resize redraws
    expect(env.translates).toEqual([
      [200, 100],
      [200, 100],
      [200, 100],
    ]);
  });

  it("scales particle positions when the canvas changes size", () => {
    const env = setup({ width: 200, height: 100 });
    const renderer = createEffectRenderer(env.canvas);
    renderer.set(effects.fireflies({ count: 2 }));
    renderer.setPaused(true);
    expect(env.translates[0]).toEqual([100, 50]);

    env.translates.length = 0;
    env.resizeTo(800, 300);
    expect(env.translates).toEqual([
      [400, 150],
      [400, 150],
    ]);
  });
});
