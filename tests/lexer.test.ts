import { test, expect, describe } from "bun:test";
import { lex } from "../src/lexer";
import { TokenType } from "../src/tokens";

describe("lexer", () => {
  test("tokenizes a palette block", () => {
    const tokens = lex(`palette slate\n  50 oklch(0.984 0.003 247.86)`);
    const types = tokens.map((t) => t.type);
    expect(types).toContain(TokenType.Palette);
    expect(types).toContain(TokenType.Ident);
    expect(types).toContain(TokenType.Indent);
    expect(types).toContain(TokenType.Value);
    expect(types).toContain(TokenType.Dedent);
    expect(types).toContain(TokenType.EOF);
  });

  test("tracks indentation depth correctly", () => {
    const src = `tokens\n  spacing\n    base 4px\n    sm 8px`;
    const tokens = lex(src);
    const indents = tokens.filter((t) => t.type === TokenType.Indent);
    const dedents = tokens.filter((t) => t.type === TokenType.Dedent);
    expect(indents.length).toBe(2);
    expect(dedents.length).toBe(2);
  });

  test("handles import with string path", () => {
    const tokens = lex(`import "./tokens.pntr"`);
    expect(tokens[0]!.type).toBe(TokenType.Import);
    expect(tokens[1]!.type).toBe(TokenType.String);
    expect(tokens[1]!.value).toBe("./tokens.pntr");
  });

  test("handles theme with from keyword", () => {
    const tokens = lex(`theme dark from light\n  bg @slate.950`);
    const types = tokens.map((t) => t.type);
    expect(types).toContain(TokenType.Theme);
    expect(types).toContain(TokenType.From);
  });

  test("strips comments", () => {
    const tokens = lex(`palette slate // my palette\n  50 oklch(0.984 0.003 247.86)`);
    const values = tokens.map((t) => t.value);
    expect(values.join("")).not.toContain("my palette");
  });

  test("handles compound variant condition line", () => {
    const tokens = lex(`compound intent:ghost + size:sm`);
    expect(tokens[0]!.type).toBe(TokenType.Compound);
    expect(tokens[1]!.type).toBe(TokenType.Value);
    expect(tokens[1]!.value).toBe("intent:ghost + size:sm");
  });

  test("handles empty input", () => {
    const tokens = lex("");
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.type).toBe(TokenType.EOF);
  });

  test("handles hyphenated CSS property names", () => {
    const tokens = lex(`  flex-direction column`);
    const ident = tokens.find((t) => t.type === TokenType.Ident);
    expect(ident?.value).toBe("flex-direction");
  });

  test("handles keyword blocks", () => {
    const keywords: [string, TokenType][] = [
      ["motion fade-in", TokenType.Motion],
      ["layout stack", TokenType.Layout],
      ["screen dashboard", TokenType.Screen],
      ["pattern reveal", TokenType.Pattern],
      ["gradient sunset", TokenType.Gradient],
      ["spring bounce", TokenType.Spring],
      ["sequence intro", TokenType.Sequence],
    ];
    for (const [src, expected] of keywords) {
      const tokens = lex(src);
      expect(tokens[0]!.type).toBe(expected);
    }
  });
});
