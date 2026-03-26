export { lex } from "./src/lexer";
export { parse } from "./src/parser";
export { resolve } from "./src/resolver";
export { compile, validate, getAvailableGenerators } from "./src/compiler";
export type { CompileOptions, CompileResult } from "./src/compiler";

export { CSSGenerator } from "./src/generators/css";
export { TailwindGenerator } from "./src/generators/tailwind";
export { ShadcnGenerator } from "./src/generators/shadcn";
export { TypeScriptGenerator } from "./src/generators/typescript";
export type { Generator, GeneratedFile } from "./src/generators/base";

export { PainterError, formatDiagnostics } from "./src/errors";
export type { Diagnostic } from "./src/errors";

export { parseOklch, formatOklch, decomposeForShadcn, autoGeneratePalette } from "./src/color";
export type { OklchColor, DecomposedColor } from "./src/color";

export type {
  PainterAST,
  ResolvedAST,
  ASTNode,
  ImportNode,
  PaletteNode,
  TokensNode,
  ThemeNode,
  MotionNode,
  LayoutNode,
  ComponentNode,
  ScreenNode,
  PatternNode,
  GradientNode,
} from "./src/ast";

export type { Token, TokenType } from "./src/tokens";
