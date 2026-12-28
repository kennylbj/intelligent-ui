import { describe, expect, test } from 'vitest';
import type { Element, Node } from '../../src/core/protocol.js';
import { share } from '../../src/react/share.js';

const copy = <Tree extends Node>(tree: Tree): Tree =>
  JSON.parse(JSON.stringify(tree));

const tree = (content: string): Element => ({
  t: 'Stack',
  k: '0',
  p: {},
  c: [
    { t: 'Text', k: '0', p: { content } },
    { t: 'Table', k: '1', p: { rows: [{ a: 1 }, { a: { $el: 'x' } }] } },
    'text',
  ],
});

describe('a new drawing', () => {
  test('is the old one when nothing has changed', () => {
    const old = tree('a');
    expect(share(old, copy(old))).toBe(old);
    expect(share('a', 'a')).toBe('a');
    expect(share(null, 'a')).toBe('a');
  });

  test('keeps the parts that are the same', () => {
    const old = tree('a');
    const now = share(old, tree('b')) as Element;
    expect(now).toEqual(tree('b'));
    expect(now).not.toBe(old);
    expect(now.c?.[0]).not.toBe(old.c?.[0]);
    expect(now.c?.[1]).toBe(old.c?.[1]);
  });

  test.each<[string, Node, Node]>([
    ['another type', { t: 'a', k: '0' }, { t: 'b', k: '0' }],
    ['a prop less', { t: 'a', k: '0', p: { x: 1 } }, { t: 'a', k: '0', p: {} }],
    ['a prop more', { t: 'a', k: '0', p: {} }, { t: 'a', k: '0', p: { x: 1 } }],
    [
      'props in another order',
      { t: 'a', k: '0', p: { x: 1, y: 2 } },
      { t: 'a', k: '0', p: { y: 2, x: 1 } },
    ],
    [
      'a child less',
      { t: 'a', k: '0', c: ['1', '2'] },
      { t: 'a', k: '0', c: ['1'] },
    ],
    ['a text for an element', { t: 'a', k: '0' }, 'a'],
    ['an element for a text', 'a', { t: 'a', k: '0' }],
    [
      'a list for an object',
      { t: 'a', k: '0', p: { x: {} } },
      { t: 'a', k: '0', p: { x: [] } },
    ],
    [
      'null for an object',
      { t: 'a', k: '0', p: { x: {} } },
      { t: 'a', k: '0', p: { x: null } },
    ],
  ])('is taken as it is: %s', (_, old, now) => {
    const wanted = JSON.stringify(now);
    const shared = share(old, copy(now));
    expect(JSON.stringify(shared)).toBe(wanted);
    expect(shared).not.toBe(old);
  });

  test('may use names that every object has', () => {
    const parse = (text: string) => JSON.parse(text) as Node;
    const old = parse('{"t":"a","k":"0","p":{"toString":1}}');
    const text = '{"t":"a","k":"0","p":{"__proto__":{},"constructor":1}}';
    expect(JSON.stringify(share(old, parse(text)))).toBe(text);
    expect(Object.keys(Object.prototype)).toEqual([]);
  });
});
