import { test, expect, describe } from "bun:test";
import { compile } from "../src/compiler";

const MINIMAL = `
palette slate
  50    oklch(0.984 0.003 247.86)
  950   oklch(0.129 0.042 264.70)

palette blue
  500   oklch(0.623 0.214 259.13)
  600   oklch(0.546 0.245 262.88)

tokens
  spacing
    base  4px
    md    16px
  radius
    base  0.5rem
  duration
    normal  200ms
  easing
    out     cubic-bezier(0.16, 1, 0.3, 1)

theme light
  bg        @slate.50
  fg        @slate.950
  primary   @blue.600
  primary-fg @blue.500
  ring      @blue.500

theme dark from light
  bg        @slate.950
  fg        @slate.50
  primary   @blue.500

motion fade-in
  keyframes
    from
      opacity 0
    to
      opacity 1
  duration 200ms
  easing ease

layout stack
  display flex
  flex-direction column
  gap 16px
  responsive md
    flex-direction row

component button
  base
    display inline-flex
    border-radius 0.5rem
  variant intent
    primary
      background ~primary
    ghost
      background transparent
  variant size
    sm
      height 32px
    md
      height 40px
  defaults
    intent primary
    size md
  compound intent:ghost + size:sm
    padding-inline 8px
  state hover
    opacity 0.9
  state disabled
    opacity 0.5
  slot icon
    width 1em
  motion enter fade-in
  a11y
    role button

gradient sunset
  type linear
  angle 135deg
  stops
    0%   @blue.500
    100% @blue.600

screen dashboard
  layout
    display grid
    grid-template-columns 260px 1fr
  responsive md
    grid-template-columns 1fr
`;

describe("CSS generator", () => {
  test("produces valid CSS output", () => {
    const result = compile(MINIMAL, { generators: ["css"] });
    const css = result.files[0]!.content;

    expect(css).toContain(":root {");
    expect(css).toContain("--spacing-base: 4px;");
    expect(css).toContain("--spacing-md: 16px;");
    expect(css).toContain("--radius-base: 0.5rem;");
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain("@keyframes fade-in");
    expect(css).toContain(".button {");
    expect(css).toContain(".button--intent-primary {");
    expect(css).toContain(".button--intent-ghost.button--size-sm {");
    expect(css).toContain(".button:hover {");
    expect(css).toContain(".button__icon {");
    expect(css).toContain(".layout-stack {");
    expect(css).toContain("@media (min-width: 768px)");
    expect(css).toContain(".gradient-sunset {");
    expect(css).toContain(".screen-dashboard {");
  });

  test("resolves semantic tokens to CSS vars", () => {
    const result = compile(MINIMAL, { generators: ["css"] });
    const css = result.files[0]!.content;
    expect(css).toContain("var(--primary)");
  });
});

describe("Tailwind generator", () => {
  test("produces @theme block", () => {
    const result = compile(MINIMAL, { generators: ["tailwind"] });
    const tw = result.files[0]!.content;

    expect(tw).toContain("@theme {");
    expect(tw).toContain("--color-slate-");
    expect(tw).toContain("--spacing-base: 4px;");
    expect(tw).toContain("--radius-base: 0.5rem;");
  });
});

describe("shadcn generator", () => {
  test("produces @layer base block with OKLCH decomposed", () => {
    const result = compile(MINIMAL, { generators: ["shadcn"] });
    const shadcn = result.files[0]!.content;

    expect(shadcn).toContain("@layer base {");
    expect(shadcn).toContain(":root {");
    expect(shadcn).toContain(".dark");
    expect(shadcn).toContain("--radius: 0.5rem;");
    expect(shadcn).toContain("%");
  });
});

describe("TypeScript generator", () => {
  test("produces typed token objects and variant types", () => {
    const result = compile(MINIMAL, { generators: ["typescript"] });
    const ts = result.files[0]!.content;

    expect(ts).toContain("export const spacing = {");
    expect(ts).toContain('base: "4px"');
    expect(ts).toContain("export type SpacingToken =");
    expect(ts).toContain("export const themeNames =");
    expect(ts).toContain("export type ThemeName =");
    expect(ts).toContain('export type ButtonIntent = "primary" | "ghost"');
    expect(ts).toContain('export type ButtonSize = "sm" | "md"');
    expect(ts).toContain("export interface ButtonProps {");
    expect(ts).toContain("export const buttonDefaults");
  });
});

describe("compile all generators", () => {
  test("produces 4 output files", () => {
    const result = compile(MINIMAL);
    expect(result.files).toHaveLength(4);
    const paths = result.files.map((f) => f.path);
    expect(paths).toContain("painter.css");
    expect(paths).toContain("painter-tailwind.css");
    expect(paths).toContain("painter-shadcn.css");
    expect(paths).toContain("painter.ts");
  });
});
