export enum TokenType {
  Palette = "Palette",
  Tokens = "Tokens",
  Theme = "Theme",
  Component = "Component",
  Variant = "Variant",
  Defaults = "Defaults",
  Base = "Base",
  From = "From",
  Compound = "Compound",
  Motion = "Motion",
  Spring = "Spring",
  Sequence = "Sequence",
  Layout = "Layout",
  Screen = "Screen",
  Pattern = "Pattern",
  Gradient = "Gradient",
  Slot = "Slot",
  State = "State",
  Responsive = "Responsive",
  A11y = "A11y",
  Import = "Import",
  Keyframes = "Keyframes",
  Stops = "Stops",
  Points = "Points",

  Ident = "Ident",
  String = "String",

  Indent = "Indent",
  Dedent = "Dedent",
  Newline = "Newline",
  EOF = "EOF",

  Value = "Value",
}

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  col: number;
}

export const KEYWORDS: Record<string, TokenType> = {
  palette: TokenType.Palette,
  tokens: TokenType.Tokens,
  theme: TokenType.Theme,
  component: TokenType.Component,
  variant: TokenType.Variant,
  defaults: TokenType.Defaults,
  base: TokenType.Base,
  from: TokenType.From,
  compound: TokenType.Compound,
  motion: TokenType.Motion,
  spring: TokenType.Spring,
  sequence: TokenType.Sequence,
  layout: TokenType.Layout,
  screen: TokenType.Screen,
  pattern: TokenType.Pattern,
  gradient: TokenType.Gradient,
  slot: TokenType.Slot,
  state: TokenType.State,
  responsive: TokenType.Responsive,
  a11y: TokenType.A11y,
  import: TokenType.Import,
  keyframes: TokenType.Keyframes,
  stops: TokenType.Stops,
  points: TokenType.Points,
};
