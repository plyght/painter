import type { ResolvedAST } from "../ast";

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface Generator {
  name: string;
  generate(ast: ResolvedAST): GeneratedFile[];
}
