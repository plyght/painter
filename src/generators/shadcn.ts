import type { ResolvedAST } from "../ast";
import type { Generator, GeneratedFile } from "./base";
import { parseOklch, decomposeForShadcn, formatDecomposed } from "../color";

const SHADCN_SEMANTIC_MAP: Record<string, string> = {
  bg: "background",
  fg: "foreground",
  primary: "primary",
  "primary-fg": "primary-foreground",
  secondary: "secondary",
  "secondary-fg": "secondary-foreground",
  muted: "muted",
  "muted-fg": "muted-foreground",
  accent: "accent",
  "accent-fg": "accent-foreground",
  destructive: "destructive",
  "destructive-fg": "destructive-foreground",
  border: "border",
  input: "input",
  ring: "ring",
  card: "card",
  "card-fg": "card-foreground",
  popover: "popover",
  "popover-fg": "popover-foreground",
};

export class ShadcnGenerator implements Generator {
  name = "shadcn";

  generate(ast: ResolvedAST): GeneratedFile[] {
    const blocks: string[] = [];

    for (const [themeName, entries] of Object.entries(ast.resolvedThemes)) {
      const selector = themeName === "light" ? ":root" : `.dark`;
      const lines: string[] = [`${selector} {`];

      for (const [key, val] of Object.entries(entries)) {
        const shadcnName = SHADCN_SEMANTIC_MAP[key] ?? key;
        const color = parseOklch(val);
        if (color) {
          const decomposed = decomposeForShadcn(color);
          lines.push(`  --${shadcnName}: ${formatDecomposed(decomposed)};`);
        } else {
          lines.push(`  --${shadcnName}: ${val};`);
        }
      }

      if (ast.resolvedTokens["radius"]?.["base"]) {
        lines.push(`  --radius: ${ast.resolvedTokens["radius"]["base"]};`);
      }

      lines.push("}");
      blocks.push(lines.join("\n"));
    }

    return [{
      path: "painter-shadcn.css",
      content: `@layer base {\n${blocks.map((b) => indent(b, 2)).join("\n\n")}\n}`,
    }];
  }
}

function indent(text: string, spaces: number): string {
  const pad = " ".repeat(spaces);
  return text
    .split("\n")
    .map((line) => (line.trim() ? pad + line : line))
    .join("\n");
}
