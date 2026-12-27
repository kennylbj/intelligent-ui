import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { spec } from '../../src/antd/spec.js';
import { type ComponentSpec, propKinds } from '../../src/core/spec.js';

const FILE = 'test/data/props.json';

/*
 * Saved chats use these components and props. When this fails because you added
 * one, add it to the file as well. Never take a line out of the file.
 */
test('every component and prop that ever existed is still there', () => {
  const now = Object.fromEntries(
    Object.entries<ComponentSpec>(spec).map(([name, component]) => [
      name,
      Object.fromEntries(propKinds(component)),
    ]),
  );
  expect(now).toEqual(JSON.parse(readFileSync(FILE, 'utf8')));
});
