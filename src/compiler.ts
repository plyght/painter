import { lex } from "./lexer";
import { parse } from "./parser";
import { resolve } from "./resolver";
import type { PainterAST, ResolvedAST } from "./ast";
import type { Generator, GeneratedFile } from "./generators/base";
import { CSSGenerator } from "./generators/css";
import { TailwindGenerator } from "./generators/tailwind";
import { ShadcnGenerator } from "./generators/shadcn";
import { TypeScriptGenerator } from "./generators/typescript";
import { PainterError } from "./errors";

export interface CompileOptions {
  generators?: string[];
}

export interface CompileResult {
  ast: PainterAST;
  resolved: ResolvedAST;
  files: GeneratedFile[];
}

const GENERATORS: Record<string, Generator> = {
  css: new CSSGenerator(),
  tailwind: new TailwindGenerator(),
  shadcn: new ShadcnGenerator(),
  typescript: new TypeScriptGenerator(),
};

export function getAvailableGenerators(): string[] {
  return Object.keys(GENERATORS);
}

export function compile(source: string, options: CompileOptions = {}): CompileResult {
  const tokens = lex(source);
  const ast = parse(tokens);
  const resolved = resolve(ast);

  const activeNames = options.generators ?? Object.keys(GENERATORS);
  const files: GeneratedFile[] = [];

  for (const name of activeNames) {
    const gen = GENERATORS[name];
    if (!gen) {
      throw new PainterError(`Unknown generator: "${name}"`, { line: 0, col: 0 });
    }
    files.push(...gen.generate(resolved));
  }

  return { ast, resolved, files };
}

export function validate(source: string): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  try {
    const tokens = lex(source);
    parse(tokens);
  } catch (e) {
    if (e instanceof PainterError) {
      errors.push(e.format());
    } else if (e instanceof Error) {
      errors.push(e.message);
    }
  }
  return { ok: errors.length === 0, errors };
}
