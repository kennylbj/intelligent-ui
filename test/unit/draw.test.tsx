import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { Element, Node } from '../../src/core/protocol.js';
import { defineKit, defineSpec } from '../../src/kit/index.js';
import { drawTree } from '../../src/react/draw.js';
import { share } from '../../src/react/share.js';

const kit = defineKit(
  defineSpec({ Box: { about: 'A box', props: { children: 'children' } } }),
  { Box: ({ children }) => <section>{children}</section> },
);
const target = () => ({
  kit,
  scope: 'ui1-',
  onWhite: new Set<string>(),
  call: () => Promise.resolve(),
  onCrash: () => {},
});
const label = (): Element => ({
  t: 'text',
  k: '0',
  p: { x: 5, y: 9 },
  c: ['label'],
});
const inside = (t: string, content: () => Node = label): Node => ({
  t,
  k: '0',
  c: [content()],
});

test.each([
  ['into a picture', inside('div'), inside('svg')],
  ['out of a picture', inside('svg'), inside('div')],
  [
    'into a picture, within a component',
    inside('div', () => inside('Box')),
    inside('svg', () => inside('Box')),
  ],
])('what is the same is drawn anew when it gets %s', (_, before, after) => {
  const fresh = renderToStaticMarkup(drawTree(after, target()));
  const same = target();
  drawTree(before, same);
  const shared = share(before, structuredClone(after));
  expect(renderToStaticMarkup(drawTree(shared, same))).toBe(fresh);
});

test('what is the same is not drawn anew', () => {
  const same = target();
  const before = inside('svg');
  const drawn = drawTree(before, same);
  expect(drawTree(share(before, inside('svg')), same)).toBe(drawn);
});
