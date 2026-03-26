import type { ResolvedAST, ComponentNode } from "../ast";
import type { Generator, GeneratedFile } from "./base";

export class TypeScriptGenerator implements Generator {
  name = "typescript";

  generate(ast: ResolvedAST): GeneratedFile[] {
    const sections: string[] = [];

    sections.push(this.genTokens(ast));
    sections.push(this.genPalettes(ast));
    sections.push(this.genThemes(ast));
    sections.push(this.genComponentTypes(ast));

    return [{
      path: "painter.ts",
      content: sections.filter(Boolean).join("\n\n"),
    }];
  }

  private genTokens(ast: ResolvedAST): string {
    const lines: string[] = [];
    for (const [cat, entries] of Object.entries(ast.resolvedTokens)) {
      const name = pascalCase(cat);
      lines.push(`export const ${camelCase(cat)} = {`);
      for (const [key, val] of Object.entries(entries)) {
        lines.push(`  ${safeKey(key)}: ${JSON.stringify(val)},`);
      }
      lines.push("} as const;");
      lines.push("");
      lines.push(`export type ${name}Token = keyof typeof ${camelCase(cat)};`);
      lines.push("");
    }
    return lines.join("\n");
  }

  private genPalettes(ast: ResolvedAST): string {
    const lines: string[] = [];
    for (const [name, shades] of Object.entries(ast.resolvedPalettes)) {
      lines.push(`export const palette${pascalCase(name)} = {`);
      for (const [shade, val] of Object.entries(shades)) {
        lines.push(`  ${safeKey(shade)}: ${JSON.stringify(val)},`);
      }
      lines.push("} as const;");
      lines.push("");
    }
    return lines.join("\n");
  }

  private genThemes(ast: ResolvedAST): string {
    const lines: string[] = [];
    const themeNames = Object.keys(ast.resolvedThemes);

    lines.push(`export const themeNames = ${JSON.stringify(themeNames)} as const;`);
    lines.push(`export type ThemeName = typeof themeNames[number];`);
    lines.push("");

    for (const [name, entries] of Object.entries(ast.resolvedThemes)) {
      lines.push(`export const theme${pascalCase(name)} = {`);
      for (const [key, val] of Object.entries(entries)) {
        lines.push(`  ${safeKey(key)}: ${JSON.stringify(val)},`);
      }
      lines.push("} as const;");
      lines.push("");
    }

    lines.push("export const themes = {");
    for (const name of themeNames) {
      lines.push(`  ${safeKey(name)}: theme${pascalCase(name)},`);
    }
    lines.push("} as const;");

    return lines.join("\n");
  }

  private genComponentTypes(ast: ResolvedAST): string {
    return ast.components.map((c) => this.genComponentType(c)).join("\n\n");
  }

  private genComponentType(c: ComponentNode): string {
    const lines: string[] = [];

    if (c.variants.length > 0) {
      for (const v of c.variants) {
        const unionParts = v.options.map((o) => JSON.stringify(o.name));
        lines.push(`export type ${pascalCase(c.name)}${pascalCase(v.name)} = ${unionParts.join(" | ")};`);
      }
      lines.push("");

      lines.push(`export interface ${pascalCase(c.name)}Props {`);
      for (const v of c.variants) {
        const typeName = `${pascalCase(c.name)}${pascalCase(v.name)}`;
        const defaultVal = c.defaults[v.name];
        if (defaultVal) {
          lines.push(`  ${v.name}?: ${typeName};`);
        } else {
          lines.push(`  ${v.name}: ${typeName};`);
        }
      }
      lines.push("}");

      if (Object.keys(c.defaults).length > 0) {
        lines.push("");
        lines.push(`export const ${camelCase(c.name)}Defaults: Required<${pascalCase(c.name)}Props> = {`);
        for (const [key, val] of Object.entries(c.defaults)) {
          lines.push(`  ${key}: ${JSON.stringify(val)},`);
        }
        lines.push("};");
      }
    }

    return lines.join("\n");
  }
}

function pascalCase(s: string): string {
  return s.replace(/(^|[-_])(\w)/g, (_, __, c) => c.toUpperCase());
}

function camelCase(s: string): string {
  const p = pascalCase(s);
  return p.charAt(0).toLowerCase() + p.slice(1);
}

function safeKey(s: string): string {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(s) ? s : JSON.stringify(s);
}
