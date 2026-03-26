import { test, expect, describe } from "bun:test";
import { compile, validate, getAvailableGenerators } from "../src/compiler";

describe("compiler", () => {
  test("lists available generators", () => {
    const gens = getAvailableGenerators();
    expect(gens).toContain("css");
    expect(gens).toContain("tailwind");
    expect(gens).toContain("shadcn");
    expect(gens).toContain("typescript");
  });

  test("compiles empty input", () => {
    const result = compile("", { generators: ["css"] });
    expect(result.files).toHaveLength(1);
    expect(result.files[0]!.content).toContain(":root {");
  });

  test("compile with specific generators", () => {
    const src = `tokens\n  spacing\n    base 4px`;
    const result = compile(src, { generators: ["css", "typescript"] });
    expect(result.files).toHaveLength(2);
  });

  test("throws on unknown generator", () => {
    expect(() => compile("", { generators: ["nonexistent"] })).toThrow("Unknown generator");
  });

  test("validate reports valid input", () => {
    const result = validate(`palette test\n  500 oklch(0.5 0.1 200)`);
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test("validate reports invalid input", () => {
    const result = validate(`palette`);
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe("end-to-end", () => {
  test("compiles minimal.pntr example", async () => {
    const source = await Bun.file("examples/minimal.pntr").text();
    const result = compile(source);
    expect(result.files.length).toBeGreaterThanOrEqual(4);

    const css = result.files.find((f) => f.path === "painter.css")!;
    expect(css.content).toContain(".button {");
    expect(css.content).toContain("@keyframes fade-in");
    expect(css.content).toContain(".layout-stack {");
    expect(css.content).toContain(".screen-dashboard {");
    expect(css.content).toContain(".gradient-sunset {");

    const tw = result.files.find((f) => f.path === "painter-tailwind.css")!;
    expect(tw.content).toContain("@theme {");

    const shadcn = result.files.find((f) => f.path === "painter-shadcn.css")!;
    expect(shadcn.content).toContain("@layer base {");

    const ts = result.files.find((f) => f.path === "painter.ts")!;
    expect(ts.content).toContain("export const spacing");
    expect(ts.content).toContain("ButtonProps");
  });
});
