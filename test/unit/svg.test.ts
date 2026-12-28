import { describe, expect, test } from 'vitest';
import type { Value } from '../../src/core/protocol.js';
import { isSvg, readAttributes, sizeOfSvg } from '../../src/react/svg.js';

const read = (p: Record<string, Value>, type = 'path', isInside = true) =>
  readAttributes({ t: type, k: '0', p }, isInside, 'ui1-');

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
    for (const text of [' ', ',', '(', 'rotate(', 'rotate(1) ', 'url(#']) {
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
