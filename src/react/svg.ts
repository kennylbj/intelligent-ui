import type { CSSProperties } from 'react';
import { LIMITS } from '../core/limits.js';
import type { Element, Value } from '../core/protocol.js';

/*
 * SVG of the program. Its tags are drawn as they are, unlike components, so
 * this file decides what gets through: no tag that loads, links to or runs
 * something, and no attribute that isn't listed here.
 */

const TAGS = new Set(
  'svg g path rect circle ellipse line polyline polygon text tspan defs linearGradient radialGradient stop clipPath marker'.split(
    ' ',
  ),
);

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
const NAME = '[^\\s"\'()\\\\]+';
const LINK = new RegExp(`^\\s*url\\(\\s*["']?#(${NAME})["']?\\s*\\)`, 'i');
const ID = new RegExp(`^${NAME}$`);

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
  const [, id] = (!PLAIN.has(name) && LINK.exec(value)) || [];
  if (id) return `url(#${scope}${id})`;
  // Without a colour, a shape would be black.
  return isColor ? 'none' : undefined;
};

/** `stroke-width`, as in HTML, is `strokeWidth` in React. */
const toCamelCase = (name: string): string =>
  name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

/** The colours were chosen for a light page, whatever the theme is. */
const PICTURE: CSSProperties = {
  display: 'block',
  width: '100%',
  background: '#fff',
};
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
  TAGS.has(type) && (isInside || type === 'svg');

/**
 * The attributes of an SVG element. `scope` keeps the ids of a UI apart from
 * those of the others on the page.
 */
export const readAttributes = (
  { t: type, p: props = {} }: Element,
  isInside: boolean,
  scope: string,
): Record<string, unknown> => {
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
    given.style = {
      ...(width ? SYMBOL : PICTURE),
      ...(given.viewBox ? SCALED : {}),
    };
  }
  return given;
};

/** How much one element counts, see `LIMITS.size`. */
export const sizeOfSvg = ({ p: props = {} }: Element): number =>
  Object.values(props)
    .map((value) => (typeof value === 'string' ? value.length : 0))
    .reduce((sum, letters) => sum + letters / LIMITS.sizedOutline, 1);
