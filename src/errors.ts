import type { Position } from "./ast";

export interface Diagnostic {
  level: "error" | "warning";
  message: string;
  pos: Position;
  file?: string;
  hint?: string;
}

export class PainterError extends Error {
  constructor(
    message: string,
    public pos: Position,
    public file?: string,
    public hint?: string,
  ) {
    super(message);
    this.name = "PainterError";
  }

  format(): string {
    const loc = this.file
      ? `${this.file}:${this.pos.line}:${this.pos.col}`
      : `${this.pos.line}:${this.pos.col}`;
    const msg = `error: ${this.message}\n  --> ${loc}`;
    return this.hint ? `${msg}\n  hint: ${this.hint}` : msg;
  }
}

export function formatDiagnostics(diagnostics: Diagnostic[]): string {
  return diagnostics
    .map((d) => {
      const loc = d.file
        ? `${d.file}:${d.pos.line}:${d.pos.col}`
        : `${d.pos.line}:${d.pos.col}`;
      const prefix = d.level === "error" ? "error" : "warn";
      const msg = `${prefix}: ${d.message}\n  --> ${loc}`;
      return d.hint ? `${msg}\n  hint: ${d.hint}` : msg;
    })
    .join("\n\n");
}
