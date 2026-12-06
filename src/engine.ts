import type { EffectDefinition, FrameInfo, Particle, Range, RenderOptions } from "./types";

/** Controls a running effect on one canvas. Framework independent. */
export interface EffectRenderer {
  /**
   * Shows `effect` with `options`, or clears the canvas when `effect` is null.
   * Safe to call on every render: particles are only rebuilt when the
   * effect's name changes, and keep their positions otherwise.
   */
  set(effect: EffectDefinition | null, options?: RenderOptions): void;
  /** Stops or resumes the animation, keeping the current frame on screen. */
  setPaused(paused: boolean): void;
  /** Stops the animation, clears the canvas and removes listeners. */
  destroy(): void;
}

const lerp = (range: Range | undefined, t: number, fallback = 0) =>
  range ? range[0] + (range[1] - range[0]) * t : fallback;

/**
 * Starts drawing effects onto `canvas`. The canvas is sized to its own CSS
 * box, so give it a size with CSS (for example `position: fixed; inset: 0`).
 */
export function createEffectRenderer(canvas: HTMLCanvasElement): EffectRenderer {
  const ctx = canvas.getContext("2d");
  let effect: EffectDefinition | null = null;
  let options: RenderOptions = {};
  let particles: Particle[] = [];
  let width = 0;
  let height = 0;
  let frameId = 0;
  let lastTimestamp = 0;
  let time = 0;
  let paused = false;
  let destroyed = false;

  const colorsOf = () => (options.colors?.length ? options.colors : effect!.colors);

  /** Recomputes a particle's size, speed, etc. from its seeds and the current options. */
  const derive = (p: Particle) => {
    const def = effect!;
    const colors = colorsOf();
    p.size = lerp(def.size, p.seeds.size) * (options.size ?? 1);
    p.speed = lerp(def.speed, p.seeds.speed) * (options.speed ?? 1);
    p.opacity = lerp(def.opacity, p.seeds.opacity);
    p.rotationSpeed = lerp(def.rotationSpeed, p.seeds.rotation);
    p.color = colors[Math.floor(p.seeds.color * colors.length)] ?? colors[0] ?? "#fff";
  };

  const spawn = (anywhere: boolean): Particle => {
    const p: Particle = {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -20,
      size: 0,
      speed: 0,
      opacity: 0,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: 0,
      color: "",
      phase: Math.random(),
      seeds: {
        size: Math.random(),
        speed: Math.random(),
        opacity: Math.random(),
        rotation: Math.random(),
        color: Math.random(),
      },
    };
    derive(p);
    return p;
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const prevWidth = width;
    const prevHeight = height;
    width = rect.width;
    height = rect.height;
    if (particles.length && width > 0 && height > 0) {
      if (prevWidth > 0 && prevHeight > 0) {
        // Keep particles spread over the whole canvas when it changes size.
        const sx = width / prevWidth;
        const sy = height / prevHeight;
        for (const p of particles) {
          p.x *= sx;
          p.y *= sy;
        }
      } else {
        // Particles spawned while the canvas had no size all sit at 0,0; scatter them.
        for (const p of particles) {
          p.x = Math.random() * width;
          p.y = Math.random() * height;
        }
      }
    }
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (paused) draw(); // resizing wipes the canvas
  };

  const clear = () => ctx?.clearRect(0, 0, width, height);

  const draw = () => {
    if (!ctx) return;
    clear();
    if (!effect) return;
    for (const p of particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.opacity;
      effect.draw(ctx, p);
      ctx.restore();
    }
  };

  const step = (dt: number) => {
    const def = effect!;
    time += dt;
    const frame: FrameInfo = { time, dt, wind: options.wind ?? 0, width, height };
    for (const p of particles) {
      def.update(p, frame);
      p.rotation += p.rotationSpeed * dt;
      const margin = Math.max(20, p.size * 4);
      if (def.wrap === "wander") {
        if (p.x < -margin) p.x = width + margin;
        else if (p.x > width + margin) p.x = -margin;
        if (p.y < -margin) p.y = height + margin;
        else if (p.y > height + margin) p.y = -margin;
      } else {
        if (p.y > height + margin) {
          p.y = -margin;
          p.x = Math.random() * width;
        }
        // Wind can push falling particles off the sides; bring them back on the other side.
        if (p.x < -margin) p.x = width + margin;
        else if (p.x > width + margin) p.x = -margin;
      }
    }
  };

  const loop = (timestamp: number) => {
    frameId = 0;
    if (!effect || paused || destroyed) return;
    // Background tabs pause rAF; cap the catch-up so particles don't jump.
    const dt = lastTimestamp ? Math.min((timestamp - lastTimestamp) / (1000 / 60), 3) : 1;
    lastTimestamp = timestamp;
    step(dt);
    draw();
    frameId = requestAnimationFrame(loop);
  };

  const start = () => {
    if (frameId || !effect || paused || destroyed) return;
    lastTimestamp = 0;
    frameId = requestAnimationFrame(loop);
  };

  const stop = () => {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  };

  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }
  resize();

  return {
    set(next, nextOptions = {}) {
      if (destroyed) return;
      const prev = effect;
      effect = next;
      options = nextOptions;

      if (!next) {
        particles = [];
        stop();
        clear();
        return;
      }

      const count = Math.max(0, Math.round(options.count ?? next.count));
      if (!prev || prev.name !== next.name) {
        particles = Array.from({ length: count }, () => spawn(true));
      } else {
        // Same effect: keep particles where they are, just re-tune them.
        if (particles.length > count) particles.length = count;
        while (particles.length < count) particles.push(spawn(true));
        particles.forEach(derive);
      }

      if (paused) draw();
      start();
    },

    setPaused(next) {
      paused = next;
      if (paused) {
        stop();
        // Pausing before the first frame would otherwise leave the canvas blank.
        draw();
      } else start();
    },

    destroy() {
      destroyed = true;
      stop();
      clear();
      observer?.disconnect();
      if (!observer) window.removeEventListener("resize", resize);
      particles = [];
      effect = null;
    },
  };
}
