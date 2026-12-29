import type { CSSProperties } from 'react';
import { LIMITS } from '../core/limits.js';
import type { Element, Node, Value } from '../core/protocol.js';
import { SVG_TAGS } from '../core/svg.js';

/*
 * SVG of the program. Its tags are drawn as they are, unlike components, so
 * this file decides what gets through: only the tags in `SVG_TAGS`, and no
 * attribute that isn't listed here.
 */

/** Numbers, words and outlines. */
const PLAIN = new Set(
  'viewBox preserveAspectRatio x y width height rx ry cx cy r x1 y1 x2 y2 dx dy fx fy fr d points pathLength offset opacity fillOpacity fillRule clipRule strokeWidth strokeOpacity strokeLinecap strokeLinejoin strokeMiterlimit strokeDasharray strokeDashoffset stopOpacity textAnchor dominantBaseline alignmentBaseline fontSize fontWeight fontFamily fontStyle letterSpacing textLength lengthAdjust gradientUnits spreadMethod clipPathUnits markerUnits markerWidth markerHeight refX refY orient visibility pointerEvents vectorEffect paintOrder cursor'.split(
    ' ',
  ),
);
const TRANSFORMS = new Set(['transform', 'gradientTransform']);
const COLORS = new Set(['fill', 'stroke', 'stopColor', 'color']);
/** These, `fill` and `stroke` can name another element of the picture. */
const LINKS = new Set(['clipPath', 'markerStart', 'markerMid', 'markerEnd']);

/**
 * The browser reads these values as CSS, where `url()` loads a file, also when
 * it is written `URL(` or `u\72l(`. So a value holds neither brackets nor
 * backslashes, except in the forms below.
 */
const UNSAFE = /[()\\]/;
const TRANSFORM =
  /^([\s,]*(matrix|translate|scale|rotate|skewX|skewY)\s*\([^()\\]*\))*\s*$/;
const COLOR =
  /^\s*(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\([^()\\]*\)\s*$/i;
/**
 * Colours of the theme. A component kit sets them as variables, `--ui-ink` and
 * so on; without one they are as listed here. Any other variable is refused:
 * the page has some too, and only it knows what is in them.
 */
const THEME = new Map([
  ['accent', '#1677ff'],
  ['soft', '#e6f4ff'],
  ['good', '#389e0d'],
  ['warn', '#d48806'],
  ['bad', '#d9363e'],
  ['ink', '#1f1f1f'],
  ['muted', '#595959'],
  ['line', '#d9d9d9'],
  ['panel', '#f5f5f5'],
]);
const VARIABLE = /^\s*var\(\s*--ui-([a-z]+)\s*(,[^()\\]*)?\)\s*$/;
const NAME = '[^\\s"\'()\\\\]+';
const LINK = new RegExp(`^\\s*url\\(\\s*["']?#(${NAME})["']?\\s*\\)`, 'i');
const ID = new RegExp(`^${NAME}$`);

/** A colour of the theme as CSS, or undefined for anything else. */
const readTheme = (value: string): string | undefined => {
  const [, name = ''] = VARIABLE.exec(value) ?? [];
  const usual = THEME.get(name);
  return usual && `var(--ui-${name}, ${usual})`;
};

/** The value of an attribute, or undefined for one that isn't drawn. */
const readValue = (
  name: string,
  value: Value,
  scope: string,
): string | number | undefined => {
  if (typeof value === 'number') return name === 'id' ? undefined : value;
  if (typeof value !== 'string') return undefined;
  if (name === 'id') return ID.test(value) ? scope + value : undefined;
  if (TRANSFORMS.has(name)) return TRANSFORM.test(value) ? value : undefined;
  const isColor = COLORS.has(name);
  if (!isColor && !LINKS.has(name) && !PLAIN.has(name)) return undefined;
  if (!UNSAFE.test(value)) return value;
  if (isColor && COLOR.test(value)) return value;
  const theme = isColor && readTheme(value);
  if (theme) return theme;
  const [, id] = (!PLAIN.has(name) && LINK.exec(value)) || [];
  if (id) return `url(#${scope}${id})`;
  // Without a colour, a shape would be black.
  return isColor ? 'none' : undefined;
};

/** `stroke-width`, as in HTML, is `strokeWidth` in React. */
const toCamelCase = (name: string): string =>
  name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

const NO_COLOR = /^\s*(none|transparent|currentcolor|inherit|url\(.*)\s*$/is;

export interface Colors {
  /** From the theme. */
  theme: boolean;
  /** Chosen by the program, for a light page. */
  own: boolean;
}
const colorsOf = new WeakMap<Element, Colors>();

/** Which colours a picture has. Unchanged elements are read only once. */
export const readColors = (node: Node): Colors => {
  if (typeof node === 'string') return { theme: false, own: false };
  const known = colorsOf.get(node);
  if (known) return known;
  const colors = { theme: false, own: false };
  for (const [name, value] of Object.entries(node.p ?? {})) {
    const known = toCamelCase(name);
    if (typeof value !== 'string' || !COLORS.has(known)) continue;
    if (readTheme(value)) colors.theme = true;
    else if (!NO_COLOR.test(String(readValue(known, value, '')))) {
      colors.own = true;
    }
  }
  for (const child of (node.c ?? []).map(readColors)) {
    colors.theme ||= child.theme;
    colors.own ||= child.own;
  }
  colorsOf.set(node, colors);
  return colors;
};

const PICTURE: CSSProperties = {
  display: 'block',
  width: '100%',
  background: '#fff',
  // As round as the panels of the components around it.
  borderRadius: 'var(--ui-round, 10px)',
};
/** Of texts and shapes that name no colour. They would be black. */
const INK: CSSProperties = { fill: `var(--ui-ink, ${THEME.get('ink')})` };
/** One with a width of its own, such as a symbol in a legend. */
const SYMBOL: CSSProperties = { maxWidth: '100%' };
/** Not higher than the screen, or the user can't see the controls as well. */
const SCALED: CSSProperties = { height: 'auto', maxHeight: '80vh' };

/** A length in pixels, or undefined for anything else. */
const toPixels = (length: unknown): number | undefined => {
  const pixels = Number(String(length ?? '').replace(/px$/, ''));
  return pixels > 0 ? pixels : undefined;
};

/** An SVG tag that is drawn. The others belong into an `<svg>`. */
export const isSvg = (type: string, isInside: boolean): boolean =>
  SVG_TAGS.has(type) && (isInside || type === 'svg');

/**
 * The attributes of an SVG element. `scope` keeps the ids of a UI apart from
 * those of the others on the page.
 */
export const readAttributes = (
  element: Element,
  isInside: boolean,
  scope: string,
): Record<string, unknown> => {
  const { t: type, p: props = {} } = element;
  const given: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) {
    const known = toCamelCase(name);
    const read = readValue(known, value, scope);
    if (read !== undefined) given[known] = read;
  }
  if (type === 'svg' && !isInside) {
    const width = toPixels(given.width);
    const height = toPixels(given.height);
    if (width && height) given.viewBox ??= `0 0 ${width} ${height}`;
  }
  return given;
};

/**
 * The attributes of a whole picture: its size, and what is behind it. Without a
 * colour of its own, it follows the theme, also a dark one.
 */
export const readLook = (
  given: Record<string, unknown>,
  { theme, own }: Colors,
): Record<string, unknown> => {
  const width = toPixels(given.width);
  const isThemed = theme && !own;
  const style = {
    ...(width ? SYMBOL : PICTURE),
    // A style wins over the attribute that the program has given.
    ...(isThemed && given.fill === undefined ? INK : {}),
    ...(isThemed && !width ? { background: 'var(--ui-paper, #fff)' } : {}),
    ...(given.viewBox ? SCALED : {}),
  };
  // Tells the kit that the other colours have to be readable on white.
  const isOnWhite = theme && own && !width;
  return { ...given, style, ...(isOnWhite ? { 'data-on-white': '' } : {}) };
};

/** How much one element counts, see `LIMITS.size`. */
export const sizeOfSvg = ({ p: props = {} }: Element): number =>
  Object.values(props)
    .map((value) => (typeof value === 'string' ? value.length : 0))
    .reduce((sum, letters) => sum + letters / LIMITS.sizedOutline, 1);
