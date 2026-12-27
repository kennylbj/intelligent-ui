import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { template } from '../../src/antd/locale/zh/guide.js';
import { spec } from '../../src/antd/spec.js';
import { buildGuide } from '../../src/core/index.js';
import { type ComponentSpec, propKinds } from '../../src/core/spec.js';

/*
 * Saved chats use these components, props and words. When this fails because
 * you added one, add it to the file as well. Never take anything out of it.
 */
test('everything that a program could ever use is still there', () => {
  const now = Object.fromEntries(
    Object.entries<ComponentSpec>(spec).map(([name, { props, accepts }]) => [
      name,
      { ...props, ...accepts },
    ]),
  );
  const file = readFileSync('test/data/props.json', 'utf8');
  expect(now).toEqual(JSON.parse(file));
});

/*
 * The wording was tested with real models. When this fails, run the evaluation
 * described in AGENTS.md with the new guide, and copy dist/guide.zh.md to
 * test/data/guide.zh.txt once it passes.
 */
test('the guide is the one that was tested', () => {
  expect(buildGuide(spec, template)).toBe(
    readFileSync('test/data/guide.zh.txt', 'utf8'),
  );
});

test('elements are allowed in rows only', () => {
  const kinds = propKinds({
    about: '',
    props: {
      label: 'string',
      rows: 'object[]?',
      options: '{value,label}[]',
      value: 'bind:string',
      onClick: 'action?',
      children: 'children',
    },
  });
  expect(Object.fromEntries(kinds)).toEqual({
    label: 'data',
    rows: 'rows',
    options: 'data',
    value: 'data',
    onChange: 'change',
    onClick: 'action',
  });
});
