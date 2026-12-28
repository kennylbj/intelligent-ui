import type { Node } from '../core/protocol.js';

const shareValue = (old: unknown, now: unknown): unknown => {
  if (Object.is(old, now)) return old;
  if (typeof old !== 'object' || old === null) return now;
  if (typeof now !== 'object' || now === null) return now;
  if (Array.isArray(old) !== Array.isArray(now)) return now;
  const before = old as Record<string, unknown>;
  const after = now as Record<string, unknown>;
  const names = Object.keys(before);
  const given = Object.keys(after);
  let isSame = given.length === names.length;
  given.forEach((name, i) => {
    if (names[i] !== name) isSame = false;
    if (!Object.hasOwn(before, name)) return;
    const value = shareValue(before[name], after[name]);
    if (value !== before[name]) isSame = false;
    after[name] = value;
  });
  return isSame ? old : now;
};

/**
 * The new drawing, with the objects of the old one wherever nothing differs.
 * Every answer of the Worker is a new drawing, and in a moving picture most of
 * it is the same as a frame ago: React and `drawNode` skip what they know.
 *
 * Changes `now`, which nobody else has seen yet.
 */
export const share = (old: Node | null, now: Node): Node =>
  shareValue(old, now) as Node;
