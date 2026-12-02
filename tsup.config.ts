import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  sourcemap: true,
  target: "es2019",
  external: ["react"],
  // The component uses hooks and the canvas, so it must be a client component
  // in React Server Component frameworks such as the Next.js App Router.
  banner: { js: '"use client";' },
});
