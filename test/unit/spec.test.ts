import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { spec } from '../../src/antd/spec.js';
import { type ComponentSpec, propKinds } from '../../src/core/spec.js';
import { guide } from '../../src/guide/index.js';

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
 * The wording was tested with a real model. When this fails, run the evaluation
 * described in AGENTS.md with the new guide, and copy dist/guide.md to
 * test/data/guide.txt once it passes.
 */
test('the guide is the one that was tested', () => {
  expect(guide).toBe(readFileSync('test/data/guide.txt', 'utf8'));
  // It is a part of every request. For something new, shorten something old.
  expect(guide.length).toBeLessThanOrEqual(8115);
  // A formatter for Markdown takes these for inline code and shortens them.
  expect(guide).toContain('(```ui, never ```jsx or ```tsx');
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
    label: 'text',
    rows: 'rows',
    options: 'data',
    value: 'text',
    onChange: 'change',
    onClick: 'action',
  });
});
