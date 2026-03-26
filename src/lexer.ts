import { TokenType, KEYWORDS, type Token } from "./tokens";

export function lex(source: string): Token[] {
  const tokens: Token[] = [];
  const lines = source.split("\n");
  const indentStack: number[] = [0];
  let lineNum = 0;

  for (const rawLine of lines) {
    lineNum++;

    const commentIdx = findCommentStart(rawLine);
    const line = commentIdx >= 0 ? rawLine.slice(0, commentIdx) : rawLine;

    const trimmed = line.trimEnd();
    if (trimmed.length === 0) continue;

    const indent = countIndent(line);

    if (indent > indentStack[indentStack.length - 1]!) {
      indentStack.push(indent);
      tokens.push({ type: TokenType.Indent, value: "", line: lineNum, col: 1 });
    } else {
      while (indent < indentStack[indentStack.length - 1]!) {
        indentStack.pop();
        tokens.push({ type: TokenType.Dedent, value: "", line: lineNum, col: 1 });
      }
    }

    tokenizeLine(trimmed, lineNum, indent, tokens);
    tokens.push({ type: TokenType.Newline, value: "\n", line: lineNum, col: trimmed.length + indent + 1 });
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: TokenType.Dedent, value: "", line: lineNum, col: 1 });
  }

  tokens.push({ type: TokenType.EOF, value: "", line: lineNum, col: 1 });
  return tokens;
}

function findCommentStart(line: string): number {
  let inString = false;
  let parenDepth = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') inString = !inString;
    if (inString) continue;
    if (ch === '(') parenDepth++;
    if (ch === ')') parenDepth--;
    if (ch === '/' && i + 1 < line.length && line[i + 1] === '/' && parenDepth === 0) {
      return i;
    }
  }
  return -1;
}

function countIndent(line: string): number {
  let count = 0;
  for (const ch of line) {
    if (ch === ' ') count++;
    else if (ch === '\t') count += 2;
    else break;
  }
  return count;
}

function tokenizeLine(line: string, lineNum: number, baseIndent: number, tokens: Token[]): void {
  let pos = 0;

  function col(): number {
    return baseIndent + pos + 1;
  }

  function peek(): string {
    return pos < line.length ? line[pos]! : "";
  }

  function advance(): string {
    return line[pos++]!;
  }

  function skipSpaces(): void {
    while (pos < line.length && (line[pos] === ' ' || line[pos] === '\t')) pos++;
  }

  function readWord(): string {
    const start = pos;
    while (pos < line.length && isWordChar(line[pos]!)) pos++;
    return line.slice(start, pos);
  }

  function readString(): string {
    advance();
    const start = pos;
    while (pos < line.length && line[pos] !== '"') {
      if (line[pos] === '\\') pos++;
      pos++;
    }
    const val = line.slice(start, pos);
    if (pos < line.length) advance();
    return val;
  }

  function readRestOfLine(): string {
    const rest = line.slice(pos).trimEnd();
    pos = line.length;
    return rest;
  }

  skipSpaces();

  if (pos >= line.length) return;

  if (line[pos] === '"') {
    const startCol = col();
    const importCheck = tokens.length > 0 && tokens[tokens.length - 1]?.type === TokenType.Import;
    const val = readString();
    tokens.push({ type: TokenType.String, value: val, line: lineNum, col: startCol });
    if (importCheck) return;
  }

  const firstWordStart = pos;
  const firstWord = readWord();

  if (firstWord === "") {
    if (peek() === '"') {
      const startCol = col();
      const val = readString();
      tokens.push({ type: TokenType.String, value: val, line: lineNum, col: startCol });
    }
    return;
  }

  const keyword = KEYWORDS[firstWord];
  if (keyword) {
    tokens.push({ type: keyword, value: firstWord, line: lineNum, col: baseIndent + firstWordStart + 1 });
    skipSpaces();

    if (keyword === TokenType.Import) {
      if (peek() === '"') {
        const startCol = col();
        const val = readString();
        tokens.push({ type: TokenType.String, value: val, line: lineNum, col: startCol });
      }
      return;
    }

    if (
      keyword === TokenType.Palette ||
      keyword === TokenType.Theme ||
      keyword === TokenType.Component ||
      keyword === TokenType.Motion ||
      keyword === TokenType.Spring ||
      keyword === TokenType.Sequence ||
      keyword === TokenType.Layout ||
      keyword === TokenType.Screen ||
      keyword === TokenType.Pattern ||
      keyword === TokenType.Gradient
    ) {
      if (pos < line.length && isWordChar(peek())) {
        const nameStart = col();
        const name = readWord();
        tokens.push({ type: TokenType.Ident, value: name, line: lineNum, col: nameStart });
        skipSpaces();

        if (keyword === TokenType.Theme) {
          if (pos < line.length) {
            const nextWord = peekWord(line, pos);
            if (nextWord === "from") {
              readWord();
              tokens.push({ type: TokenType.From, value: "from", line: lineNum, col: col() - 4 });
              skipSpaces();
              if (pos < line.length && isWordChar(peek())) {
                const parentStart = col();
                const parent = readWord();
                tokens.push({ type: TokenType.Ident, value: parent, line: lineNum, col: parentStart });
              }
            }
          }
        }
      }
      return;
    }

    if (
      keyword === TokenType.Variant ||
      keyword === TokenType.State ||
      keyword === TokenType.Slot ||
      keyword === TokenType.Responsive
    ) {
      if (pos < line.length && isWordChar(peek())) {
        const nameStart = col();
        const name = readWord();
        tokens.push({ type: TokenType.Ident, value: name, line: lineNum, col: nameStart });
      }
      return;
    }

    if (keyword === TokenType.Compound) {
      const rest = readRestOfLine();
      if (rest) {
        tokens.push({ type: TokenType.Value, value: rest, line: lineNum, col: col() });
      }
      return;
    }

    if (pos < line.length) {
      tokens.pop();
      tokens.push({ type: TokenType.Ident, value: firstWord, line: lineNum, col: baseIndent + firstWordStart + 1 });
      const rest = readRestOfLine();
      if (rest) {
        tokens.push({ type: TokenType.Value, value: rest, line: lineNum, col: col() });
      }
    }
    return;
  }

  let key = firstWord;
  while (pos < line.length && line[pos] === '-' && pos + 1 < line.length && isWordChar(line[pos + 1]!)) {
    key += advance();
    key += readWord();
  }

  const keyCol = baseIndent + firstWordStart + 1;

  skipSpaces();

  if (pos < line.length) {
    const rest = readRestOfLine();
    tokens.push({ type: TokenType.Ident, value: key, line: lineNum, col: keyCol });
    if (rest) {
      tokens.push({ type: TokenType.Value, value: rest, line: lineNum, col: col() });
    }
  } else {
    tokens.push({ type: TokenType.Ident, value: key, line: lineNum, col: keyCol });
  }
}

function peekWord(line: string, pos: number): string {
  let p = pos;
  while (p < line.length && (line[p] === ' ' || line[p] === '\t')) p++;
  const start = p;
  while (p < line.length && isWordChar(line[p]!)) p++;
  return line.slice(start, p);
}

function isWordChar(ch: string): boolean {
  return /[a-zA-Z0-9_\-.%]/.test(ch);
}
