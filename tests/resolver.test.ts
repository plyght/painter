import { test, expect, describe } from "bun:test";
import { lex } from "../src/lexer";
import { parse } from "../src/parser";
import { resolve } from "../src/resolver";

describe("resolver", () => {
  test("builds palette table", () => {
    const src = `palette blue\n  500 oklch(0.623 0.214 259.13)\n  600 oklch(0.546 0.245 262.88)`;
    const resolved = resolve(parse(lex(src)));
    expect(resolved.resolvedPalettes["blue"]?.["500"]).toBe("oklch(0.623 0.214 259.13)");
  });

  test("resolves palette references in themes", () => {
    const src = [
      "palette slate",
      "  50 oklch(0.984 0.003 247.86)",
      "  900 oklch(0.208 0.042 265.75)",
      "theme light",
      "  bg @slate.50",
      "  fg @slate.900",
    ].join("\n");
    const resolved = resolve(parse(lex(src)));
    expect(resolved.resolvedThemes["light"]?.["bg"]).toBe("oklch(0.984 0.003 247.86)");
    expect(resolved.resolvedThemes["light"]?.["fg"]).toBe("oklch(0.208 0.042 265.75)");
  });

  test("resolves theme inheritance", () => {
    const src = [
      "palette slate",
      "  50 oklch(0.984 0.003 247.86)",
      "  950 oklch(0.129 0.042 264.70)",
      "theme light",
      "  bg @slate.50",
      "  fg @slate.950",
      "theme dark from light",
      "  bg @slate.950",
    ].join("\n");
    const resolved = resolve(parse(lex(src)));
    expect(resolved.resolvedThemes["dark"]?.["bg"]).toBe("oklch(0.129 0.042 264.70)");
    expect(resolved.resolvedThemes["dark"]?.["fg"]).toBe("oklch(0.129 0.042 264.70)");
  });

  test("resolves token self-references", () => {
    const src = [
      "tokens",
      "  spacing",
      "    base 4px",
      "    sm calc($spacing.base * 2)",
    ].join("\n");
    const resolved = resolve(parse(lex(src)));
    expect(resolved.resolvedTokens["spacing"]?.["sm"]).toBe("calc(4px * 2)");
  });

  test("resolves semantic references to CSS vars", () => {
    const src = [
      "component button",
      "  base",
      "    background ~primary",
      "    color ~primary-fg",
    ].join("\n");
    const resolved = resolve(parse(lex(src)));
    expect(resolved.components[0]!.base["background"]).toBe("var(--primary)");
    expect(resolved.components[0]!.base["color"]).toBe("var(--primary-fg)");
  });

  test("resolves token references in layout", () => {
    const src = [
      "tokens",
      "  spacing",
      "    md 16px",
      "layout stack",
      "  gap $spacing.md",
    ].join("\n");
    const resolved = resolve(parse(lex(src)));
    expect(resolved.layouts[0]!.properties["gap"]).toBe("16px");
  });

  test("auto-generates missing palette shades", () => {
    const src = [
      "palette test",
      "  50 oklch(0.984 0.003 247.86)",
      "  950 oklch(0.129 0.042 264.70)",
    ].join("\n");
    const resolved = resolve(parse(lex(src)));
    const shades = resolved.resolvedPalettes["test"]!;
    expect(shades["500"]).toBeDefined();
    expect(shades["200"]).toBeDefined();
  });

  test("throws on unknown parent theme", () => {
    const src = `theme dark from nonexistent\n  bg red`;
    expect(() => resolve(parse(lex(src)))).toThrow("unknown theme");
  });
});
