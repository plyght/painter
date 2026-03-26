import type { ResolvedAST, ComponentNode, MotionNode, LayoutNode, ScreenNode, GradientNode } from "../ast";
import type { Generator, GeneratedFile } from "./base";

const BREAKPOINTS: Record<string, string> = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
};

export class CSSGenerator implements Generator {
  name = "css";

  generate(ast: ResolvedAST): GeneratedFile[] {
    const sections: string[] = [];

    sections.push(this.genTokenCustomProps(ast));
    sections.push(this.genThemes(ast));
    sections.push(this.genKeyframes(ast));
    sections.push(this.genLayouts(ast));
    sections.push(this.genComponents(ast));
    sections.push(this.genScreens(ast));
    sections.push(this.genGradients(ast));

    return [{
      path: "painter.css",
      content: sections.filter(Boolean).join("\n\n"),
    }];
  }

  private genTokenCustomProps(ast: ResolvedAST): string {
    const lines: string[] = [":root {"];
    for (const [cat, entries] of Object.entries(ast.resolvedTokens)) {
      for (const [key, val] of Object.entries(entries)) {
        lines.push(`  --${cat}-${key}: ${val};`);
      }
    }
    for (const [name, shades] of Object.entries(ast.resolvedPalettes)) {
      for (const [shade, val] of Object.entries(shades)) {
        lines.push(`  --palette-${name}-${shade}: ${val};`);
      }
    }
    lines.push("}");
    return lines.join("\n");
  }

  private genThemes(ast: ResolvedAST): string {
    const blocks: string[] = [];
    for (const [name, entries] of Object.entries(ast.resolvedThemes)) {
      const selector = name === "light" ? ":root" : `[data-theme="${name}"]`;
      const lines: string[] = [`${selector} {`];
      for (const [key, val] of Object.entries(entries)) {
        lines.push(`  --${key}: ${val};`);
      }
      lines.push("}");
      blocks.push(lines.join("\n"));
    }
    return blocks.join("\n\n");
  }

  private genKeyframes(ast: ResolvedAST): string {
    return ast.motions.map((m) => this.genMotion(m)).filter(Boolean).join("\n\n");
  }

  private genMotion(m: MotionNode): string {
    const parts: string[] = [];

    if (m.keyframes.length > 0) {
      const kfLines: string[] = [`@keyframes ${m.name} {`];
      for (const kf of m.keyframes) {
        kfLines.push(`  ${kf.selector} {`);
        for (const [prop, val] of Object.entries(kf.properties)) {
          kfLines.push(`    ${prop}: ${val};`);
        }
        kfLines.push("  }");
      }
      kfLines.push("}");
      parts.push(kfLines.join("\n"));
    }

    const duration = m.properties["duration"] ?? "200ms";
    const easing = m.properties["easing"] ?? "ease";
    parts.push(`.motion-${m.name} {\n  animation: ${m.name} ${duration} ${easing};\n}`);

    return parts.join("\n\n");
  }

  private genLayouts(ast: ResolvedAST): string {
    return ast.layouts.map((l) => this.genLayout(l)).filter(Boolean).join("\n\n");
  }

  private genLayout(l: LayoutNode): string {
    const parts: string[] = [];
    const lines: string[] = [`.layout-${l.name} {`];
    for (const [prop, val] of Object.entries(l.properties)) {
      lines.push(`  ${prop}: ${val};`);
    }
    lines.push("}");
    parts.push(lines.join("\n"));

    for (const [bp, props] of Object.entries(l.responsive)) {
      const mediaWidth = BREAKPOINTS[bp] ?? bp;
      const rLines: string[] = [`@media (min-width: ${mediaWidth}) {`];
      rLines.push(`  .layout-${l.name} {`);
      for (const [prop, val] of Object.entries(props)) {
        rLines.push(`    ${prop}: ${val};`);
      }
      rLines.push("  }");
      rLines.push("}");
      parts.push(rLines.join("\n"));
    }

    return parts.join("\n\n");
  }

  private genComponents(ast: ResolvedAST): string {
    return ast.components.map((c) => this.genComponent(c)).filter(Boolean).join("\n\n");
  }

  private genComponent(c: ComponentNode): string {
    const parts: string[] = [];

    const baseLines: string[] = [`.${c.name} {`];
    for (const [prop, val] of Object.entries(c.base)) {
      baseLines.push(`  ${prop}: ${val};`);
    }
    baseLines.push("}");
    parts.push(baseLines.join("\n"));

    for (const variant of c.variants) {
      for (const opt of variant.options) {
        const cls = `.${c.name}--${variant.name}-${opt.name}`;
        const vLines: string[] = [`${cls} {`];
        for (const [prop, val] of Object.entries(opt.properties)) {
          vLines.push(`  ${prop}: ${val};`);
        }
        vLines.push("}");
        parts.push(vLines.join("\n"));
      }
    }

    for (const compound of c.compounds) {
      const selectors = Object.entries(compound.conditions)
        .map(([v, o]) => `.${c.name}--${v}-${o}`)
        .join("");
      const cvLines: string[] = [`${selectors} {`];
      for (const [prop, val] of Object.entries(compound.properties)) {
        cvLines.push(`  ${prop}: ${val};`);
      }
      cvLines.push("}");
      parts.push(cvLines.join("\n"));
    }

    const stateMap: Record<string, string> = {
      hover: ":hover",
      focus: ":focus-visible",
      active: ":active",
      disabled: ":disabled",
      "focus-within": ":focus-within",
    };

    for (const state of c.states) {
      const pseudo = stateMap[state.name] ?? `:${state.name}`;
      const sLines: string[] = [`.${c.name}${pseudo} {`];
      for (const [prop, val] of Object.entries(state.properties)) {
        sLines.push(`  ${prop}: ${val};`);
      }
      sLines.push("}");
      parts.push(sLines.join("\n"));
    }

    for (const slot of c.slots) {
      const slLines: string[] = [`.${c.name}__${slot.name} {`];
      for (const [prop, val] of Object.entries(slot.properties)) {
        slLines.push(`  ${prop}: ${val};`);
      }
      slLines.push("}");
      parts.push(slLines.join("\n"));
    }

    return parts.join("\n\n");
  }

  private genScreens(ast: ResolvedAST): string {
    return ast.screens.map((s) => this.genScreen(s)).filter(Boolean).join("\n\n");
  }

  private genScreen(s: ScreenNode): string {
    const parts: string[] = [];
    const lines: string[] = [`.screen-${s.name} {`];
    for (const [prop, val] of Object.entries(s.layout)) {
      lines.push(`  ${prop}: ${val};`);
    }
    lines.push("}");
    parts.push(lines.join("\n"));

    for (const [bp, props] of Object.entries(s.responsive)) {
      const mediaWidth = BREAKPOINTS[bp] ?? bp;
      const rLines: string[] = [`@media (min-width: ${mediaWidth}) {`];
      rLines.push(`  .screen-${s.name} {`);
      for (const [prop, val] of Object.entries(props)) {
        rLines.push(`    ${prop}: ${val};`);
      }
      rLines.push("  }");
      rLines.push("}");
      parts.push(rLines.join("\n"));
    }

    return parts.join("\n\n");
  }

  private genGradients(ast: ResolvedAST): string {
    return ast.gradients.map((g) => this.genGradient(g)).filter(Boolean).join("\n\n");
  }

  private genGradient(g: GradientNode): string {
    const stops = g.stops.map((s) => `${s.color} ${s.position}`).join(", ");
    const angle = g.properties["angle"] ?? "180deg";

    let value: string;
    if (g.type === "radial") {
      const shape = g.properties["shape"] ?? "ellipse";
      value = `radial-gradient(${shape}, ${stops})`;
    } else if (g.type === "conic") {
      value = `conic-gradient(from ${angle}, ${stops})`;
    } else {
      value = `linear-gradient(${angle}, ${stops})`;
    }

    return `.gradient-${g.name} {\n  background: ${value};\n}`;
  }
}
