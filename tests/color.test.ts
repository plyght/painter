import { test, expect, describe } from "bun:test";
import { parseOklch, formatOklch, decomposeForShadcn, formatDecomposed, autoGeneratePalette } from "../src/color";

describe("color", () => {
  test("parses OKLCH string", () => {
    const color = parseOklch("oklch(0.623 0.214 259.13)");
    expect(color).not.toBeNull();
    expect(color!.l).toBeCloseTo(0.623, 3);
    expect(color!.c).toBeCloseTo(0.214, 3);
    expect(color!.h).toBeCloseTo(259.13, 2);
  });

  test("returns null for non-OKLCH", () => {
    expect(parseOklch("red")).toBeNull();
    expect(parseOklch("#ff0000")).toBeNull();
  });

  test("formats OKLCH color", () => {
    const result = formatOklch({ l: 0.623, c: 0.214, h: 259.13 });
    expect(result).toBe("oklch(0.623 0.214 259.13)");
  });

  test("decomposes for shadcn format", () => {
    const color = { l: 0.623, c: 0.214, h: 259.13 };
    const decomposed = decomposeForShadcn(color);
    expect(decomposed.l).toBeCloseTo(62.3, 1);
    expect(decomposed.s).toBeCloseTo(21.4, 1);
    expect(decomposed.h).toBeCloseTo(259.13, 2);
  });

  test("formats decomposed color", () => {
    const result = formatDecomposed({ l: 62.3, s: 21.4, h: 259.13 });
    expect(result).toBe("62.3% 21.4% 259.13");
  });

  test("auto-generates palette shades via interpolation", () => {
    const defined: Record<string, string> = {
      "50": "oklch(0.984 0.003 247.86)",
      "950": "oklch(0.129 0.042 264.70)",
    };
    const result = autoGeneratePalette(defined);
    expect(Object.keys(result).length).toBeGreaterThan(2);
    expect(result["500"]).toBeDefined();
    expect(result["50"]).toBe(defined["50"]);
    expect(result["950"]).toBe(defined["950"]);
  });

  test("preserves already-defined shades", () => {
    const defined: Record<string, string> = {
      "50": "oklch(0.984 0.003 247.86)",
      "500": "oklch(0.554 0.046 257.42)",
      "950": "oklch(0.129 0.042 264.70)",
    };
    const result = autoGeneratePalette(defined);
    expect(result["500"]).toBe(defined["500"]);
  });
});
