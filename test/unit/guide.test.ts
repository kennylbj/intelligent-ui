import { expect, test } from 'vitest';
import { buildGuide, defineSpec } from '../../src/core/index.js';
import { propKinds } from '../../src/core/spec.js';

const spec = defineSpec({
  Box: { about: 'A box', props: { children: 'children', row: 'boolean?' } },
  Slider: {
    about: 'A slider',
    props: { label: 'string', value: 'bind:number', tone: '"a"|"b"?' },
    accepts: { min: 'number?' },
  },
  Button: { about: 'A button', props: { onClick: 'action' } },
});

const template = {
  text: 'Use:\n{{components}}\nEnd',
  nested: 'has children',
  stop: '. ',
};

test('the guide lists every component with its props', () => {
  expect(buildGuide(spec, template)).toBe(
    [
      'Use:',
      '- <Box> A box. row?: boolean; has children',
      "- <Slider> A slider. label: string; value: number; tone?: 'a'|'b'; onChange: (value) => void",
      '- <Button> A button. onClick: () => void',
      'End',
    ].join('\n'),
  );
});

test('text with replacement patterns is copied as it is', () => {
  const odd = defineSpec({ Money: { about: "$& $1 $'", props: {} } });
  expect(buildGuide(odd, template)).toContain("- <Money> $& $1 $'. ");
});

test('a template without a place for the list is refused', () => {
  expect(() => buildGuide(spec, { ...template, text: 'Use' })).toThrow(
    '{{components}}',
  );
});

test('the renderer knows which props to pass on and which are clicks', () => {
  expect(Object.fromEntries(propKinds(spec.Slider))).toEqual({
    label: 'data',
    value: 'data',
    tone: 'data',
    min: 'data',
    onChange: 'change',
  });
  expect(Object.fromEntries(propKinds(spec.Button))).toEqual({
    onClick: 'action',
  });
  expect(propKinds(spec.Box).has('children')).toBe(false);
});
