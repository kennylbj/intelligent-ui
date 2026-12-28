/** The SVG tags a program can draw with. None loads, links to or runs anything. */
export const SVG_TAGS: ReadonlySet<string> = new Set(
  'svg g path rect circle ellipse line polyline polygon text tspan defs linearGradient radialGradient stop clipPath marker'.split(
    ' ',
  ),
);
