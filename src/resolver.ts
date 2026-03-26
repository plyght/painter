import type {
  PainterAST,
  ResolvedAST,
  ComponentNode,
  LayoutNode,
  ScreenNode,
  MotionNode,
  GradientNode,
  PatternNode,
} from "./ast";
import { PainterError } from "./errors";
import { autoGeneratePalette } from "./color";

type SymbolTable = Record<string, Record<string, string>>;

export function resolve(ast: PainterAST): ResolvedAST {
  const palettes = buildPaletteTable(ast);
  const tokens = buildTokenTable(ast);
  const themes = buildThemeTable(ast, palettes);

  const ctx: ResolveContext = { palettes, tokens, themes };

  const resolvedAST: ResolvedAST = {
    ...ast,
    motions: ast.motions.map((m) => resolveMotion(m, ctx)),
    layouts: ast.layouts.map((l) => resolveLayout(l, ctx)),
    components: ast.components.map((c) => resolveComponent(c, ctx)),
    screens: ast.screens.map((s) => resolveScreen(s, ctx)),
    patterns: ast.patterns.map((p) => resolvePattern(p, ctx)),
    gradients: ast.gradients.map((g) => resolveGradient(g, ctx)),
    resolvedPalettes: palettes,
    resolvedTokens: tokens,
    resolvedThemes: themes,
  };

  return resolvedAST;
}

interface ResolveContext {
  palettes: SymbolTable;
  tokens: SymbolTable;
  themes: SymbolTable;
}

function buildPaletteTable(ast: PainterAST): SymbolTable {
  const table: SymbolTable = {};
  for (const p of ast.palettes) {
    table[p.name] = autoGeneratePalette(p.shades);
  }
  return table;
}

function buildTokenTable(ast: PainterAST): SymbolTable {
  const table: SymbolTable = {};
  for (const tokNode of ast.tokens) {
    for (const cat of tokNode.categories) {
      if (!table[cat.name]) table[cat.name] = {};
      for (const [key, val] of Object.entries(cat.entries)) {
        table[cat.name]![key] = val;
      }
    }
  }

  let changed = true;
  let iterations = 0;
  while (changed && iterations < 20) {
    changed = false;
    iterations++;
    for (const cat of Object.values(table)) {
      for (const [key, val] of Object.entries(cat)) {
        const resolved = resolveTokenRefs(val, table);
        if (resolved !== val) {
          cat[key] = resolved;
          changed = true;
        }
      }
    }
  }

  return table;
}

function resolveTokenRefs(value: string, tokens: SymbolTable): string {
  return value.replace(/\$([a-zA-Z0-9_-]+)\.([a-zA-Z0-9_-]+)/g, (match, cat, name) => {
    const resolved = tokens[cat]?.[name];
    return resolved !== undefined ? resolved : match;
  });
}

function buildThemeTable(ast: PainterAST, palettes: SymbolTable): SymbolTable {
  const table: SymbolTable = {};

  for (const theme of ast.themes) {
    const base: Record<string, string> = {};

    if (theme.extends) {
      const parent = table[theme.extends];
      if (!parent) {
        throw new PainterError(
          `Theme "${theme.name}" extends unknown theme "${theme.extends}"`,
          theme.pos,
        );
      }
      Object.assign(base, parent);
    }

    for (const [key, val] of Object.entries(theme.entries)) {
      base[key] = resolvePaletteRef(val, palettes);
    }

    table[theme.name] = base;
  }

  return table;
}

function resolvePaletteRef(value: string, palettes: SymbolTable): string {
  return value.replace(/@([a-zA-Z0-9_-]+)\.([a-zA-Z0-9_-]+)/g, (match, name, shade) => {
    const resolved = palettes[name]?.[shade];
    return resolved !== undefined ? resolved : match;
  });
}

function resolveValue(value: string, ctx: ResolveContext): string {
  let result = value;
  result = resolvePaletteRef(result, ctx.palettes);
  result = resolveTokenRefs(result, ctx.tokens);
  result = result.replace(/~([a-zA-Z0-9_-]+)/g, (match, name) => {
    return `var(--${name})`;
  });
  return result;
}

function resolveProps(
  props: Record<string, string>,
  ctx: ResolveContext,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(props)) {
    out[k] = resolveValue(v, ctx);
  }
  return out;
}

function resolveMotion(m: MotionNode, ctx: ResolveContext): MotionNode {
  return {
    ...m,
    properties: resolveProps(m.properties, ctx),
    keyframes: m.keyframes.map((kf) => ({
      ...kf,
      properties: resolveProps(kf.properties, ctx),
    })),
  };
}

function resolveLayout(l: LayoutNode, ctx: ResolveContext): LayoutNode {
  const responsive: Record<string, Record<string, string>> = {};
  for (const [bp, props] of Object.entries(l.responsive)) {
    responsive[bp] = resolveProps(props, ctx);
  }
  return { ...l, properties: resolveProps(l.properties, ctx), responsive };
}

function resolveComponent(c: ComponentNode, ctx: ResolveContext): ComponentNode {
  return {
    ...c,
    base: resolveProps(c.base, ctx),
    variants: c.variants.map((v) => ({
      ...v,
      options: v.options.map((o) => ({
        ...o,
        properties: resolveProps(o.properties, ctx),
      })),
    })),
    states: c.states.map((s) => ({
      ...s,
      properties: resolveProps(s.properties, ctx),
    })),
    slots: c.slots.map((s) => ({
      ...s,
      properties: resolveProps(s.properties, ctx),
    })),
    compounds: c.compounds.map((cv) => ({
      ...cv,
      properties: resolveProps(cv.properties, ctx),
    })),
    a11y: resolveProps(c.a11y, ctx),
  };
}

function resolveScreen(s: ScreenNode, ctx: ResolveContext): ScreenNode {
  const responsive: Record<string, Record<string, string>> = {};
  for (const [bp, props] of Object.entries(s.responsive)) {
    responsive[bp] = resolveProps(props, ctx);
  }
  return { ...s, layout: resolveProps(s.layout, ctx), responsive };
}

function resolvePattern(p: PatternNode, ctx: ResolveContext): PatternNode {
  return { ...p, properties: resolveProps(p.properties, ctx) };
}

function resolveGradient(g: GradientNode, ctx: ResolveContext): GradientNode {
  return {
    ...g,
    properties: resolveProps(g.properties, ctx),
    stops: g.stops.map((s) => ({
      ...s,
      color: resolveValue(s.color, ctx),
    })),
  };
}
