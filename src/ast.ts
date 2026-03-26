export interface Position {
  line: number;
  col: number;
}

export interface ImportNode {
  kind: "import";
  path: string;
  pos: Position;
}

export interface PaletteNode {
  kind: "palette";
  name: string;
  shades: Record<string, string>;
  pos: Position;
}

export interface TokenCategory {
  name: string;
  entries: Record<string, string>;
}

export interface TokensNode {
  kind: "tokens";
  categories: TokenCategory[];
  pos: Position;
}

export interface ThemeNode {
  kind: "theme";
  name: string;
  extends?: string;
  entries: Record<string, string>;
  pos: Position;
}

export interface KeyframeStop {
  selector: string;
  properties: Record<string, string>;
}

export interface MotionNode {
  kind: "motion";
  name: string;
  keyframes: KeyframeStop[];
  properties: Record<string, string>;
  pos: Position;
}

export interface SpringNode {
  kind: "spring";
  name: string;
  properties: Record<string, string>;
  pos: Position;
}

export interface SequenceNode {
  kind: "sequence";
  name: string;
  properties: Record<string, string>;
  pos: Position;
}

export interface LayoutNode {
  kind: "layout";
  name: string;
  properties: Record<string, string>;
  responsive: Record<string, Record<string, string>>;
  pos: Position;
}

export interface VariantOption {
  name: string;
  properties: Record<string, string>;
}

export interface ComponentVariant {
  name: string;
  options: VariantOption[];
}

export interface ComponentSlot {
  name: string;
  properties: Record<string, string>;
}

export interface ComponentState {
  name: string;
  properties: Record<string, string>;
}

export interface ComponentMotion {
  trigger: string;
  animation: string;
}

export interface CompoundVariant {
  conditions: Record<string, string>;
  properties: Record<string, string>;
}

export interface ComponentNode {
  kind: "component";
  name: string;
  base: Record<string, string>;
  variants: ComponentVariant[];
  slots: ComponentSlot[];
  states: ComponentState[];
  motions: ComponentMotion[];
  a11y: Record<string, string>;
  defaults: Record<string, string>;
  compounds: CompoundVariant[];
  pos: Position;
}

export interface ScreenNode {
  kind: "screen";
  name: string;
  layout: Record<string, string>;
  responsive: Record<string, Record<string, string>>;
  pos: Position;
}

export interface PatternNode {
  kind: "pattern";
  name: string;
  properties: Record<string, string>;
  pos: Position;
}

export interface GradientStop {
  position: string;
  color: string;
}

export interface MeshPoint {
  x: string;
  y: string;
  color: string;
  opacity: string;
}

export interface GradientNode {
  kind: "gradient";
  name: string;
  type: string;
  properties: Record<string, string>;
  stops: GradientStop[];
  meshPoints: MeshPoint[];
  pos: Position;
}

export type ASTNode =
  | ImportNode
  | PaletteNode
  | TokensNode
  | ThemeNode
  | MotionNode
  | SpringNode
  | SequenceNode
  | LayoutNode
  | ComponentNode
  | ScreenNode
  | PatternNode
  | GradientNode;

export interface PainterAST {
  imports: ImportNode[];
  palettes: PaletteNode[];
  tokens: TokensNode[];
  themes: ThemeNode[];
  motions: MotionNode[];
  springs: SpringNode[];
  sequences: SequenceNode[];
  layouts: LayoutNode[];
  components: ComponentNode[];
  screens: ScreenNode[];
  patterns: PatternNode[];
  gradients: GradientNode[];
}

export interface ResolvedAST extends PainterAST {
  resolvedPalettes: Record<string, Record<string, string>>;
  resolvedTokens: Record<string, Record<string, string>>;
  resolvedThemes: Record<string, Record<string, string>>;
}
