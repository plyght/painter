import { test, expect, describe } from "bun:test";
import { lex } from "../src/lexer";
import { parse } from "../src/parser";

describe("parser", () => {
  test("parses palette", () => {
    const ast = parse(lex(`palette slate\n  50 oklch(0.984 0.003 247.86)\n  500 oklch(0.554 0.046 257.42)`));
    expect(ast.palettes).toHaveLength(1);
    expect(ast.palettes[0]!.name).toBe("slate");
    expect(ast.palettes[0]!.shades["50"]).toBe("oklch(0.984 0.003 247.86)");
    expect(ast.palettes[0]!.shades["500"]).toBe("oklch(0.554 0.046 257.42)");
  });

  test("parses tokens with categories", () => {
    const src = `tokens\n  spacing\n    base 4px\n    sm 8px\n  radius\n    base 0.5rem`;
    const ast = parse(lex(src));
    expect(ast.tokens).toHaveLength(1);
    expect(ast.tokens[0]!.categories).toHaveLength(2);
    expect(ast.tokens[0]!.categories[0]!.name).toBe("spacing");
    expect(ast.tokens[0]!.categories[0]!.entries["base"]).toBe("4px");
  });

  test("parses theme with inheritance", () => {
    const src = `theme light\n  bg @slate.50\n  fg @slate.900\ntheme dark from light\n  bg @slate.950`;
    const ast = parse(lex(src));
    expect(ast.themes).toHaveLength(2);
    expect(ast.themes[1]!.extends).toBe("light");
    expect(ast.themes[1]!.entries["bg"]).toBe("@slate.950");
  });

  test("parses motion with keyframes", () => {
    const src = `motion fade-in\n  keyframes\n    from\n      opacity 0\n    to\n      opacity 1\n  duration 200ms`;
    const ast = parse(lex(src));
    expect(ast.motions).toHaveLength(1);
    expect(ast.motions[0]!.keyframes).toHaveLength(2);
    expect(ast.motions[0]!.properties["duration"]).toBe("200ms");
  });

  test("parses layout with responsive", () => {
    const src = `layout stack\n  display flex\n  flex-direction column\n  responsive md\n    flex-direction row`;
    const ast = parse(lex(src));
    expect(ast.layouts).toHaveLength(1);
    expect(ast.layouts[0]!.properties["display"]).toBe("flex");
    expect(ast.layouts[0]!.responsive["md"]?.["flex-direction"]).toBe("row");
  });

  test("parses full component", () => {
    const src = [
      "component button",
      "  base",
      "    display inline-flex",
      "  variant intent",
      "    primary",
      "      background blue",
      "    ghost",
      "      background transparent",
      "  variant size",
      "    sm",
      "      height 32px",
      "    md",
      "      height 40px",
      "  defaults",
      "    intent primary",
      "    size md",
      "  compound intent:ghost + size:sm",
      "    padding-inline 8px",
      "  state hover",
      "    opacity 0.9",
      "  state disabled",
      "    opacity 0.5",
      "  slot icon",
      "    width 1em",
      "  motion enter fade-in",
      "  a11y",
      "    role button",
    ].join("\n");

    const ast = parse(lex(src));
    const c = ast.components[0]!;
    expect(c.name).toBe("button");
    expect(c.base["display"]).toBe("inline-flex");
    expect(c.variants).toHaveLength(2);
    expect(c.variants[0]!.options).toHaveLength(2);
    expect(c.defaults["intent"]).toBe("primary");
    expect(c.compounds).toHaveLength(1);
    expect(c.compounds[0]!.conditions["intent"]).toBe("ghost");
    expect(c.states).toHaveLength(2);
    expect(c.slots).toHaveLength(1);
    expect(c.motions).toHaveLength(1);
    expect(c.a11y["role"]).toBe("button");
  });

  test("parses screen", () => {
    const src = `screen dashboard\n  layout\n    display grid\n  responsive md\n    display flex`;
    const ast = parse(lex(src));
    expect(ast.screens).toHaveLength(1);
    expect(ast.screens[0]!.layout["display"]).toBe("grid");
    expect(ast.screens[0]!.responsive["md"]?.["display"]).toBe("flex");
  });

  test("parses pattern", () => {
    const src = `pattern scroll-reveal\n  trigger scroll\n  animation fade-in\n  threshold 0.15`;
    const ast = parse(lex(src));
    expect(ast.patterns).toHaveLength(1);
    expect(ast.patterns[0]!.properties["trigger"]).toBe("scroll");
  });

  test("parses gradient with stops", () => {
    const src = `gradient sunset\n  type linear\n  angle 135deg\n  stops\n    0% red\n    100% blue`;
    const ast = parse(lex(src));
    expect(ast.gradients).toHaveLength(1);
    expect(ast.gradients[0]!.type).toBe("linear");
    expect(ast.gradients[0]!.stops).toHaveLength(2);
  });

  test("parses import", () => {
    const ast = parse(lex(`import "./tokens.pntr"`));
    expect(ast.imports).toHaveLength(1);
    expect(ast.imports[0]!.path).toBe("./tokens.pntr");
  });

  test("parses spring and sequence", () => {
    const src = `spring bounce\n  stiffness 300\n  damping 10\nsequence intro\n  steps fade-in,scale-in`;
    const ast = parse(lex(src));
    expect(ast.springs).toHaveLength(1);
    expect(ast.springs[0]!.properties["stiffness"]).toBe("300");
    expect(ast.sequences).toHaveLength(1);
  });
});
