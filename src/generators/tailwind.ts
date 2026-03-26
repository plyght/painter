import type { ResolvedAST } from "../ast";
import type { Generator, GeneratedFile } from "./base";

const TOKEN_TO_TW_NAMESPACE: Record<string, string> = {
  spacing: "spacing",
  radius: "radius",
  shadow: "shadow",
  font: "font-family",
  "font-size": "font-size",
  type: "font-size",
  leading: "line-height",
  tracking: "letter-spacing",
  z: "z-index",
  duration: "transition-duration",
  easing: "transition-timing-function",
  breakpoint: "screens",
};

export class TailwindGenerator implements Generator {
  name = "tailwind";

  generate(ast: ResolvedAST): GeneratedFile[] {
    const lines: string[] = ["@theme {"];

    for (const [name, shades] of Object.entries(ast.resolvedPalettes)) {
      for (const [shade, val] of Object.entries(shades)) {
        lines.push(`  --color-${name}-${shade}: ${val};`);
      }
    }

    for (const theme of ast.themes) {
      const resolved = ast.resolvedThemes[theme.name];
      if (!resolved) continue;
      for (const [key, val] of Object.entries(resolved)) {
        lines.push(`  --color-${key}: ${val};`);
      }
    }

    for (const [cat, entries] of Object.entries(ast.resolvedTokens)) {
      const ns = TOKEN_TO_TW_NAMESPACE[cat] ?? cat;
      for (const [key, val] of Object.entries(entries)) {
        lines.push(`  --${ns}-${key}: ${val};`);
      }
    }

    lines.push("}");

    return [{
      path: "painter-tailwind.css",
      content: lines.join("\n"),
    }];
  }
}
