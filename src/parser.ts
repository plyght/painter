import { TokenType, type Token } from "./tokens";
import type {
  PainterAST,
  ImportNode,
  PaletteNode,
  TokensNode,
  TokenCategory,
  ThemeNode,
  MotionNode,
  KeyframeStop,
  SpringNode,
  SequenceNode,
  LayoutNode,
  ComponentNode,
  ComponentVariant,
  VariantOption,
  ComponentSlot,
  ComponentState,
  ComponentMotion,
  CompoundVariant,
  ScreenNode,
  PatternNode,
  GradientNode,
  GradientStop,
  MeshPoint,
  Position,
} from "./ast";
import { PainterError } from "./errors";

export function parse(tokens: Token[]): PainterAST {
  const parser = new Parser(tokens);
  return parser.parse();
}

class Parser {
  private pos = 0;
  private tokens: Token[];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): PainterAST {
    const ast: PainterAST = {
      imports: [],
      palettes: [],
      tokens: [],
      themes: [],
      motions: [],
      springs: [],
      sequences: [],
      layouts: [],
      components: [],
      screens: [],
      patterns: [],
      gradients: [],
    };

    while (!this.isAtEnd()) {
      this.skipNewlines();
      if (this.isAtEnd()) break;

      const tok = this.peek();
      switch (tok.type) {
        case TokenType.Import:
          ast.imports.push(this.parseImport());
          break;
        case TokenType.Palette:
          ast.palettes.push(this.parsePalette());
          break;
        case TokenType.Tokens:
          ast.tokens.push(this.parseTokens());
          break;
        case TokenType.Theme:
          ast.themes.push(this.parseTheme());
          break;
        case TokenType.Motion:
          ast.motions.push(this.parseMotion());
          break;
        case TokenType.Spring:
          ast.springs.push(this.parseSpring());
          break;
        case TokenType.Sequence:
          ast.sequences.push(this.parseSequence());
          break;
        case TokenType.Layout:
          ast.layouts.push(this.parseLayout());
          break;
        case TokenType.Component:
          ast.components.push(this.parseComponent());
          break;
        case TokenType.Screen:
          ast.screens.push(this.parseScreen());
          break;
        case TokenType.Pattern:
          ast.patterns.push(this.parsePattern());
          break;
        case TokenType.Gradient:
          ast.gradients.push(this.parseGradient());
          break;
        default:
          this.advance();
          break;
      }
    }

    return ast;
  }

  private parseImport(): ImportNode {
    const tok = this.expect(TokenType.Import);
    const pathTok = this.expect(TokenType.String);
    this.skipNewlines();
    return { kind: "import", path: pathTok.value, pos: this.posFrom(tok) };
  }

  private parsePalette(): PaletteNode {
    const tok = this.expect(TokenType.Palette);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();
    const shades = this.parseIndentedProperties();
    return { kind: "palette", name, shades, pos: this.posFrom(tok) };
  }

  private parseTokens(): TokensNode {
    const tok = this.expect(TokenType.Tokens);
    this.skipNewlines();
    const categories: TokenCategory[] = [];

    if (this.check(TokenType.Indent)) {
      this.advance();

      while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
        this.skipNewlines();
        if (this.check(TokenType.Dedent)) break;

        const nameTok = this.expectIdentLike();
        const catName = nameTok.value;
        this.skipNewlines();

        if (this.check(TokenType.Indent)) {
          const entries = this.parseIndentedProperties();
          categories.push({ name: catName, entries });
        } else if (this.check(TokenType.Value)) {
          const val = this.advance().value;
          this.skipNewlines();
          categories.push({ name: catName, entries: { [catName]: val } });
        } else {
          categories.push({ name: catName, entries: {} });
        }
      }

      if (this.check(TokenType.Dedent)) this.advance();
    }

    return { kind: "tokens", categories, pos: this.posFrom(tok) };
  }

  private parseTheme(): ThemeNode {
    const tok = this.expect(TokenType.Theme);
    const name = this.expect(TokenType.Ident).value;
    let extendsName: string | undefined;

    if (this.check(TokenType.From)) {
      this.advance();
      extendsName = this.expect(TokenType.Ident).value;
    }

    this.skipNewlines();
    const entries = this.parseIndentedProperties();
    return { kind: "theme", name, extends: extendsName, entries, pos: this.posFrom(tok) };
  }

  private parseMotion(): MotionNode {
    const tok = this.expect(TokenType.Motion);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();

    const keyframes: KeyframeStop[] = [];
    const properties: Record<string, string> = {};

    if (this.check(TokenType.Indent)) {
      this.advance();

      while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
        this.skipNewlines();
        if (this.check(TokenType.Dedent)) break;

        if (this.check(TokenType.Keyframes)) {
          this.advance();
          this.skipNewlines();

          if (this.check(TokenType.Indent)) {
            this.advance();

            while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
              this.skipNewlines();
              if (this.check(TokenType.Dedent)) break;

              const selectorTok = this.expectIdentLike();
              this.skipNewlines();
              const props = this.parseIndentedProperties();
              keyframes.push({ selector: selectorTok.value, properties: props });
            }

            if (this.check(TokenType.Dedent)) this.advance();
          }
        } else {
          const key = this.expectIdentLike().value;
          if (this.check(TokenType.Value)) {
            properties[key] = this.advance().value;
          }
          this.skipNewlines();
        }
      }

      if (this.check(TokenType.Dedent)) this.advance();
    }

    return { kind: "motion", name, keyframes, properties, pos: this.posFrom(tok) };
  }

  private parseSpring(): SpringNode {
    const tok = this.expect(TokenType.Spring);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();
    const properties = this.parseIndentedProperties();
    return { kind: "spring", name, properties, pos: this.posFrom(tok) };
  }

  private parseSequence(): SequenceNode {
    const tok = this.expect(TokenType.Sequence);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();
    const properties = this.parseIndentedProperties();
    return { kind: "sequence", name, properties, pos: this.posFrom(tok) };
  }

  private parseLayout(): LayoutNode {
    const tok = this.expect(TokenType.Layout);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();

    const properties: Record<string, string> = {};
    const responsive: Record<string, Record<string, string>> = {};

    if (this.check(TokenType.Indent)) {
      this.advance();

      while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
        this.skipNewlines();
        if (this.check(TokenType.Dedent)) break;

        if (this.check(TokenType.Responsive)) {
          this.advance();
          const bp = this.expect(TokenType.Ident).value;
          this.skipNewlines();
          responsive[bp] = this.parseIndentedProperties();
        } else {
          const key = this.expectIdentLike().value;
          if (this.check(TokenType.Value)) {
            properties[key] = this.advance().value;
          }
          this.skipNewlines();
        }
      }

      if (this.check(TokenType.Dedent)) this.advance();
    }

    return { kind: "layout", name, properties, responsive, pos: this.posFrom(tok) };
  }

  private parseComponent(): ComponentNode {
    const tok = this.expect(TokenType.Component);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();

    const node: ComponentNode = {
      kind: "component",
      name,
      base: {},
      variants: [],
      slots: [],
      states: [],
      motions: [],
      a11y: {},
      defaults: {},
      compounds: [],
      pos: this.posFrom(tok),
    };

    if (this.check(TokenType.Indent)) {
      this.advance();

      while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
        this.skipNewlines();
        if (this.check(TokenType.Dedent)) break;

        const cur = this.peek();

        if (cur.type === TokenType.Base) {
          this.advance();
          this.skipNewlines();
          node.base = this.parseIndentedProperties();
        } else if (cur.type === TokenType.Variant) {
          node.variants.push(this.parseVariant());
        } else if (cur.type === TokenType.Defaults) {
          this.advance();
          this.skipNewlines();
          node.defaults = this.parseIndentedProperties();
        } else if (cur.type === TokenType.Compound) {
          node.compounds.push(this.parseCompound());
        } else if (cur.type === TokenType.State) {
          node.states.push(this.parseState());
        } else if (cur.type === TokenType.Slot) {
          node.slots.push(this.parseSlot());
        } else if (cur.type === TokenType.Motion) {
          node.motions.push(this.parseComponentMotion());
        } else if (cur.type === TokenType.A11y) {
          this.advance();
          this.skipNewlines();
          node.a11y = this.parseIndentedProperties();
        } else {
          this.advance();
        }
      }

      if (this.check(TokenType.Dedent)) this.advance();
    }

    return node;
  }

  private parseVariant(): ComponentVariant {
    this.expect(TokenType.Variant);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();

    const options: VariantOption[] = [];

    if (this.check(TokenType.Indent)) {
      this.advance();

      while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
        this.skipNewlines();
        if (this.check(TokenType.Dedent)) break;

        const optName = this.expectIdentLike().value;
        this.skipNewlines();
        const properties = this.parseIndentedProperties();
        options.push({ name: optName, properties });
      }

      if (this.check(TokenType.Dedent)) this.advance();
    }

    return { name, options };
  }

  private parseCompound(): CompoundVariant {
    this.expect(TokenType.Compound);
    const conditionStr = this.check(TokenType.Value) ? this.advance().value : "";
    this.skipNewlines();

    const conditions: Record<string, string> = {};
    for (const part of conditionStr.split("+")) {
      const trimmed = part.trim();
      const [variantName, optionName] = trimmed.split(":");
      if (variantName && optionName) {
        conditions[variantName.trim()] = optionName.trim();
      }
    }

    const properties = this.parseIndentedProperties();
    return { conditions, properties };
  }

  private parseState(): ComponentState {
    this.expect(TokenType.State);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();
    const properties = this.parseIndentedProperties();
    return { name, properties };
  }

  private parseSlot(): ComponentSlot {
    this.expect(TokenType.Slot);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();
    const properties = this.parseIndentedProperties();
    return { name, properties };
  }

  private parseComponentMotion(): ComponentMotion {
    this.expect(TokenType.Motion);
    const nameTok = this.expect(TokenType.Ident);
    const trigger = nameTok.value;
    let animation = "";
    if (this.check(TokenType.Value)) {
      animation = this.advance().value;
    } else if (this.check(TokenType.Ident)) {
      animation = this.advance().value;
    }
    this.skipNewlines();
    return { trigger, animation };
  }

  private parseScreen(): ScreenNode {
    const tok = this.expect(TokenType.Screen);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();

    const layout: Record<string, string> = {};
    const responsive: Record<string, Record<string, string>> = {};

    if (this.check(TokenType.Indent)) {
      this.advance();

      while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
        this.skipNewlines();
        if (this.check(TokenType.Dedent)) break;

        if (this.check(TokenType.Layout)) {
          this.advance();
          this.skipNewlines();
          const props = this.parseIndentedProperties();
          Object.assign(layout, props);
        } else if (this.check(TokenType.Responsive)) {
          this.advance();
          const bp = this.expect(TokenType.Ident).value;
          this.skipNewlines();
          responsive[bp] = this.parseIndentedProperties();
        } else {
          const key = this.expectIdentLike().value;
          if (this.check(TokenType.Value)) {
            layout[key] = this.advance().value;
          }
          this.skipNewlines();
        }
      }

      if (this.check(TokenType.Dedent)) this.advance();
    }

    return { kind: "screen", name, layout, responsive, pos: this.posFrom(tok) };
  }

  private parsePattern(): PatternNode {
    const tok = this.expect(TokenType.Pattern);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();
    const properties = this.parseIndentedProperties();
    return { kind: "pattern", name, properties, pos: this.posFrom(tok) };
  }

  private parseGradient(): GradientNode {
    const tok = this.expect(TokenType.Gradient);
    const name = this.expect(TokenType.Ident).value;
    this.skipNewlines();

    let type = "linear";
    const properties: Record<string, string> = {};
    const stops: GradientStop[] = [];
    const meshPoints: MeshPoint[] = [];

    if (this.check(TokenType.Indent)) {
      this.advance();

      while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
        this.skipNewlines();
        if (this.check(TokenType.Dedent)) break;

        if (this.check(TokenType.Stops)) {
          this.advance();
          this.skipNewlines();

          if (this.check(TokenType.Indent)) {
            this.advance();

            while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
              this.skipNewlines();
              if (this.check(TokenType.Dedent)) break;

              const position = this.expectIdentLike().value;
              const color = this.check(TokenType.Value) ? this.advance().value : "";
              stops.push({ position, color });
              this.skipNewlines();
            }

            if (this.check(TokenType.Dedent)) this.advance();
          }
        } else if (this.check(TokenType.Points)) {
          this.advance();
          this.skipNewlines();

          if (this.check(TokenType.Indent)) {
            this.advance();

            while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
              this.skipNewlines();
              if (this.check(TokenType.Dedent)) break;

              const parts = this.expectIdentLike().value;
              const rest = this.check(TokenType.Value) ? this.advance().value : "";
              const allParts = `${parts} ${rest}`.trim().split(/\s+/);
              if (allParts.length >= 4) {
                meshPoints.push({
                  x: allParts[0]!,
                  y: allParts[1]!,
                  color: allParts[2]!,
                  opacity: allParts[3]!,
                });
              }
              this.skipNewlines();
            }

            if (this.check(TokenType.Dedent)) this.advance();
          }
        } else {
          const key = this.expectIdentLike().value;
          if (this.check(TokenType.Value)) {
            const val = this.advance().value;
            if (key === "type") type = val;
            else properties[key] = val;
          }
          this.skipNewlines();
        }
      }

      if (this.check(TokenType.Dedent)) this.advance();
    }

    return { kind: "gradient", name, type, properties, stops, meshPoints, pos: this.posFrom(tok) };
  }

  private parseIndentedProperties(): Record<string, string> {
    const props: Record<string, string> = {};

    if (!this.check(TokenType.Indent)) return props;
    this.advance();

    while (!this.check(TokenType.Dedent) && !this.isAtEnd()) {
      this.skipNewlines();
      if (this.check(TokenType.Dedent)) break;

      if (this.isIdentLike()) {
        const key = this.advance().value;
        if (this.check(TokenType.Value)) {
          props[key] = this.advance().value;
        }
      } else {
        this.advance();
      }
      this.skipNewlines();
    }

    if (this.check(TokenType.Dedent)) this.advance();
    return props;
  }

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: TokenType.EOF, value: "", line: 0, col: 0 };
  }

  private check(type: TokenType): boolean {
    return this.peek().type === type;
  }

  private advance(): Token {
    const tok = this.peek();
    if (this.pos < this.tokens.length) this.pos++;
    return tok;
  }

  private expect(type: TokenType): Token {
    const tok = this.peek();
    if (tok.type !== type) {
      throw new PainterError(
        `Expected ${type}, got ${tok.type} ("${tok.value}")`,
        { line: tok.line, col: tok.col },
      );
    }
    return this.advance();
  }

  private isIdentLike(): boolean {
    const t = this.peek().type;
    return t === TokenType.Ident || (t !== TokenType.Indent && t !== TokenType.Dedent
      && t !== TokenType.Newline && t !== TokenType.EOF && t !== TokenType.Value
      && t !== TokenType.String);
  }

  private expectIdentLike(): Token {
    if (this.isIdentLike()) return this.advance();
    const tok = this.peek();
    throw new PainterError(
      `Expected identifier, got ${tok.type} ("${tok.value}")`,
      { line: tok.line, col: tok.col },
    );
  }

  private skipNewlines(): void {
    while (this.check(TokenType.Newline)) this.advance();
  }

  private isAtEnd(): boolean {
    return this.peek().type === TokenType.EOF;
  }

  private posFrom(tok: Token): Position {
    return { line: tok.line, col: tok.col };
  }
}
