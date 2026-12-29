import { describe, expect, test } from 'vitest';
import type { Element, Value } from '../../src/core/protocol.js';
import { isSvg, readAttributes, sizeOfSvg } from '../../src/react/svg.js';

const read = (p: Record<string, Value>, type = 'path', isInside = true) =>
  readAttributes({ t: type, k: '0', p }, isInside, 'ui1-', new Set());

test('tags are drawn in a picture only, as text was before', () => {
  expect(isSvg('svg', false)).toBe(true);
  expect(isSvg('text', false)).toBe(false);
  expect(isSvg('text', true)).toBe(true);
  for (const type of [
    ...['image', 'use', 'a', 'script', 'style', 'foreignObject', 'animate'],
    ...['set', 'filter', 'feImage', 'pattern', 'mask', 'title', 'textPath'],
    ...['constructor', '__proto__'],
  ]) {
    expect(isSvg(type, true), type).toBe(false);
  }
});

describe('attributes', () => {
  test('of a shape are passed on', () => {
    const shape = {
      d: 'M0 0L1.5,-2e3z',
      fill: '#1677ff',
      stroke: 'rgba(0, 0, 0, 0.5)',
      strokeWidth: 2,
      strokeDasharray: '4 2',
      transform: 'translate(10, 20) rotate(-45 1 2),scale(.5)',
      fontFamily: '"Fira Sans", sans-serif',
      cursor: 'grab',
    };
    expect(read(shape)).toEqual(shape);
    expect(read({ transform: 'rotate(1' + ')' })).toEqual({
      transform: 'rotate(1)',
    });
  });

  test('may be written as in HTML', () => {
    expect(read({ 'stroke-width': 2, 'text-anchor': 'middle' })).toEqual({
      strokeWidth: 2,
      textAnchor: 'middle',
    });
  });

  test('that are not listed are dropped', () => {
    expect(
      read({
        href: '/leak',
        'xlink:href': '/leak',
        xlinkHref: '/leak',
        style: { position: 'fixed' },
        className: 'evil',
        class: 'evil',
        filter: 'url(#a)',
        mask: 'url(#a)',
        onLoad: { $fn: 'x' },
        onMouseOver: { $fn: 'x' },
        dangerouslySetInnerHTML: { __html: '<img>' },
        ref: 'x',
        children: 'x',
        is: 'x-y',
        fill: { $fn: 'x' },
        d: ['M0'],
        x: true,
        y: null,
        ['__proto__']: 'x',
      }),
    ).toEqual({});
  });

  test('take the colours of the theme by name', () => {
    for (const color of [
      'var(--ui-accent)',
      ' var( --ui-accent ) ',
      'var(--ui-accent, red)',
    ]) {
      expect(read({ fill: color }), color).toEqual({
        fill: 'var(--ui-accent, #1677ff)',
      });
    }
    for (const color of [
      'var(--ui-size)',
      'var(--ant-color-primary)',
      'var(--ui-accent, url(/leak))',
      'var(--ui-accent) url(/leak)',
      'var(--ui-accent, var(--x))',
      'var(--ui-constructor)',
    ]) {
      expect(read({ fill: color }), color).toEqual({ fill: 'none' });
    }
    expect(read({ cursor: 'var(--ui-accent)' })).toEqual({});
  });

  test('that would load a file are dropped', () => {
    for (const url of [
      'url(/leak)',
      'url("https://example.com/x#a")',
      'URL(//example.com#a)',
      'u\\72l(/leak)',
      '\\75rl(#a) url(/leak)',
      'url(#a',
      'url()',
      'image-set("/leak" 1x)',
      'src("/leak")',
      'rgb(0,0,0) url(/leak)',
      'red url(/leak)',
      'var(--x, url(/leak))',
      'url(#a\\29 url(/leak)',
    ]) {
      expect(read({ fill: url }), url).toEqual({ fill: 'none' });
      expect(read({ markerEnd: url, clipPath: url }), url).toEqual({});
      expect(read({ cursor: url, d: url, transform: url }), url).toEqual({});
    }
    // The rest of a value never gets through.
    expect(read({ stroke: 'url(#a) url(/leak)' })).toEqual({
      stroke: 'url(#ui1-a)',
    });
    expect(read({ cursor: 'url(#a), auto' })).toEqual({});
  });

  test('with ids stay within their UI', () => {
    expect(read({ id: 'sky' }, 'linearGradient')).toEqual({ id: 'ui1-sky' });
    for (const url of ['url(#sky)', "url('#sky')", ' URL( "#sky" ) ']) {
      expect(read({ fill: url, clipPath: url }), url).toEqual({
        fill: 'url(#ui1-sky)',
        clipPath: 'url(#ui1-sky)',
      });
    }
    expect(read({ id: 'a b' })).toEqual({});
    expect(read({ id: 1 })).toEqual({});
  });

  test('of any length are read in time', () => {
    const start = performance.now();
    for (const text of [
      ...[' ', ',', '(', 'rotate(', 'rotate(1) ', 'url(#'],
      ...['var(', 'var(--ui-accent,'],
    ]) {
      const long = text.repeat(20_000);
      read({ transform: long, fill: long, clipPath: `url(#${long}`, id: long });
    }
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe('the size of a picture', () => {
  const styleOf = (p: Record<string, Value>) => read(p, 'svg', false).style;

  test('is that of its place, and its shape comes from the viewBox', () => {
    const whole = { width: '100%', height: 'auto', maxHeight: '80vh' };
    expect(styleOf({ viewBox: '0 0 680 400' })).toMatchObject(whole);
    expect(
      styleOf({ viewBox: '0 0 680 400', width: '100%', height: 400 }),
    ).toMatchObject(whole);
  });

  test('can be fixed, but fits into its place', () => {
    const symbol = read({ width: 16, height: '12px' }, 'svg', false);
    expect(symbol).toMatchObject({ width: 16, viewBox: '0 0 16 12' });
    expect(symbol.style).toEqual({
      maxWidth: '100%',
      height: 'auto',
      maxHeight: '80vh',
    });
  });

  test('keeps a height without which it would have none', () => {
    expect(styleOf({ height: 200 })).not.toHaveProperty('height');
  });

  test('is its own business within another picture', () => {
    expect(read({ width: 10 }, 'svg', true)).toEqual({ width: 10 });
  });

  test('counts by its outlines', () => {
    const size = (d: string) => sizeOfSvg({ t: 'path', k: '0', p: { d } });
    expect(size('')).toBe(1);
    expect(size('L1,1'.repeat(100))).toBe(5);
  });
});

describe('a picture', () => {
  /** The attributes of a picture with shapes in these colours. */
  const look = (fills: Value[], onWhite = new Set<string>(), p = {}) => {
    const c = fills.map((fill, i) => ({ t: 'path', k: `${i}`, p: { fill } }));
    const group: Element = { t: 'g', k: '0', c };
    const svg: Element = { t: 'svg', k: '0', p, c: [group] };
    return readAttributes(svg, false, '', onWhite);
  };

  test('with nothing but colours of the theme follows it', () => {
    // A colour that is refused is none.
    const fills = ['var(--ui-soft)', 'none', 'url(#a)', 'var(--other)'];
    const { style, ...rest } = look(fills);
    expect(style).toMatchObject({
      background: 'var(--ui-paper, #fff)',
      fill: 'var(--ui-ink, #1f1f1f)',
    });
    expect(rest).toEqual({});
  });

  test('with a colour of its own stays on white', () => {
    for (const color of ['#123456', 'white', 'rgb(1, 2, 3)']) {
      const { style, ...rest } = look(['var(--ui-soft)', color]);
      expect(style).toMatchObject({ background: '#fff' });
      expect(style).not.toHaveProperty('fill');
      expect(rest).toEqual({ 'data-on-white': '' });
    }
    for (const all of [look(['red']), look([])]) {
      expect(all.style).toMatchObject({ background: '#fff' });
      expect(all).not.toHaveProperty('data-on-white');
    }
  });

  test('stays on white when its own colour is gone again', () => {
    const onWhite = new Set<string>();
    const calm = ['var(--ui-soft)', 'none'];
    expect(look(calm, onWhite)).not.toHaveProperty('data-on-white');
    look(['var(--ui-soft)', '#ffd43b'], onWhite);
    expect(look(calm, onWhite)).toHaveProperty('data-on-white');
    // Another picture of the same UI doesn't mind.
    const other = look(calm, onWhite, { viewBox: '0 0 1 1' });
    expect(other).not.toHaveProperty('data-on-white');
  });

  test('of a small size has no background', () => {
    const p = { width: 16, height: 16 };
    const { style } = look(['var(--ui-good)'], new Set(), p);
    expect(style).not.toHaveProperty('background');
  });
});
