import { LIMITS } from '../core/limits.js';
import type { Drawing, Failure } from '../core/protocol.js';

/*
 * A program shares its realm with the guest runtime and can make it return
 * anything. This is the check that decides what may leave the Worker: the
 * page draws recursively and must not meet bad shapes or endless nesting.
 */

const MAX_VALUES = 250_000;
const MAX_ASKS = 10;
const CODES = new Set([
  'compile',
  'render',
  'handler',
  'timeout',
  'limit',
  'sandbox',
]);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function bad(what: string): never {
  throw new TypeError(`Unexpected ${what} from the sandbox`);
}

const checkTree = (tree: unknown): void => {
  let nodes = 0;
  let values = 0;

  const checkNode = (node: unknown, level: number): void => {
    if (++nodes > LIMITS.nodes + 1) bad('number of elements');
    if (typeof node === 'string') return;
    if (level > LIMITS.elementDepth + 1) bad('nesting');
    if (!isObject(node)) bad('element');
    if (typeof node.t !== 'string') bad('element type');
    if (typeof node.k !== 'string') bad('element key');
    if (node.p !== undefined) {
      if (!isObject(node.p)) bad('props');
      for (const value of Object.values(node.p)) checkValue(value, 0, level);
    }
    if (node.c !== undefined) {
      if (!Array.isArray(node.c)) bad('children');
      for (const child of node.c) checkNode(child, level + 1);
    }
  };

  const checkValue = (value: unknown, depth: number, level: number): void => {
    if (++values > MAX_VALUES) bad('amount of data');
    if (typeof value !== 'object' || value === null) return;
    if (depth > LIMITS.dataDepth + 1) bad('nesting');
    if (Array.isArray(value)) {
      if (value.length > LIMITS.items) bad('list length');
      for (const item of value) checkValue(item, depth + 1, level);
      return;
    }
    if ('$fn' in value && typeof value.$fn !== 'string') bad('handler');
    if ('$el' in value) {
      checkNode(value.$el, level + 1);
    } else {
      for (const item of Object.values(value)) {
        checkValue(item, depth + 1, level);
      }
    }
  };

  checkNode(tree, 0);
};

export interface Result {
  drawing?: Drawing;
  error?: Failure;
}

export const readResult = (text: string): Result => {
  if (text.length > LIMITS.drawing + LIMITS.state) {
    return { error: { code: 'limit', message: 'The drawing is too large' } };
  }
  const { drawing, error } = JSON.parse(text) as Record<string, unknown>;
  const result: Result = {};

  if (error !== undefined) {
    if (!isObject(error)) bad('error');
    const code = String(error.code);
    result.error = {
      code: (CODES.has(code) ? code : 'render') as Failure['code'],
      message: String(error.message).slice(0, 500),
    };
  }
  if (drawing !== undefined) {
    if (!isObject(drawing)) bad('drawing');
    const { tree, state, asks } = drawing;
    checkTree(tree);
    if (state !== null && typeof state !== 'string') bad('state');
    if (!Array.isArray(asks)) bad('text');
    result.drawing = {
      tree: tree as Drawing['tree'],
      state: state as string | null,
      asks: asks
        .filter((ask) => typeof ask === 'string')
        .slice(-MAX_ASKS)
        .map((ask: string) => ask.slice(0, LIMITS.ask)),
    };
  }
  return result;
};
