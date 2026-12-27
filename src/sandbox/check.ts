import { LIMITS } from '../core/limits.js';
import type {
  Drawing,
  Element,
  Failure,
  Node,
  Value,
} from '../core/protocol.js';
import { visibleText } from '../core/text.js';

/*
 * A program shares its realm with the guest runtime and can make it return
 * anything. This is the check that decides what may leave the Worker: it
 * builds a new drawing from the shapes that the page knows. The page draws
 * recursively and trusts these shapes.
 */

const MAX_VALUES = 250_000;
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

class CheckError extends Error {}

function bad(what: string): never {
  throw new CheckError(`Unexpected ${what} from the sandbox`);
}

function tooLarge(what: string): never {
  throw new CheckError(`The drawing has too many ${what}`);
}

/** Text that no line can break in: no spaces, and nothing from East Asia. */
const WORD = /[^\s\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\ufe30-\uffef]+/g;

const shorten = (text: string, length: number): string =>
  text.length > length ? `${text.slice(0, length)}\u2026` : text;

const cut = (text: string): string =>
  text.length > LIMITS.word
    ? shorten(
        text.replace(WORD, (word) => shorten(word, LIMITS.word)),
        LIMITS.text,
      )
    : text;

const readTree = (tree: unknown): Node => {
  let nodes = 0;
  let components = 0;
  let values = 0;

  const readNode = (node: unknown, level: number): Node => {
    if (++nodes > LIMITS.nodes + 1) tooLarge('elements');
    if (typeof node === 'string') return cut(node);
    return readElement(node, level);
  };

  const readElement = (node: unknown, level: number): Element => {
    if (level > LIMITS.elementDepth + 1) tooLarge('levels');
    if (!isObject(node)) bad('element');
    const { t: type, k: key, p: props, c: children } = node;
    if (typeof type !== 'string') bad('element type');
    if (typeof key !== 'string') bad('element key');
    if (/^[A-Z]/.test(type) && ++components > LIMITS.components) {
      tooLarge('components');
    }
    const element: Element = { t: type, k: key };
    if (props !== undefined) {
      if (!isObject(props)) bad('props');
      element.p = readObject(props, (value) =>
        isObject(value) && '$fn' in value
          ? readHandler(value)
          : readValue(value, 0, level),
      );
    }
    if (children !== undefined) {
      if (!Array.isArray(children)) bad('children');
      element.c = children.map((child) => readNode(child, level + 1));
    }
    return element;
  };

  const readHandler = ({ $fn: handler }: Record<string, unknown>): Value => {
    if (typeof handler !== 'string') bad('handler');
    return { $fn: handler };
  };

  const readObject = (
    object: Record<string, unknown>,
    read: (value: unknown) => Value,
  ): { [key: string]: Value } =>
    Object.fromEntries(
      Object.entries(object).map(([key, value]) => [key, read(value)]),
    );

  const readValue = (value: unknown, depth: number, level: number): Value => {
    if (++values > MAX_VALUES) tooLarge('values');
    switch (typeof value) {
      case 'string':
        return cut(value);
      case 'number':
      case 'boolean':
        return value;
      case 'object':
        break;
      default:
        bad('value');
    }
    if (value === null) return null;
    if (depth > LIMITS.dataDepth + 1) tooLarge('levels');
    if (Array.isArray(value)) {
      if (value.length > LIMITS.items) tooLarge('items');
      return value.map((item) => readValue(item, depth + 1, level));
    }
    const object = value as Record<string, unknown>;
    if ('$fn' in object) bad('handler');
    if ('$el' in object) {
      const element = readElement(object.$el, level + 1);
      return { $el: element as unknown as Value };
    }
    return readObject(object, (item) => readValue(item, depth + 1, level));
  };

  return readNode(tree, 0);
};

export interface Result {
  drawing?: Drawing;
  error?: Failure;
}

const failed = (message: string): Result => ({
  error: { code: 'limit', message },
});

const readDrawing = (drawing: unknown): Drawing => {
  if (!isObject(drawing)) bad('drawing');
  const { tree, state, lossy, asks } = drawing;
  if (state !== null && typeof state !== 'string') bad('state');
  if (!Array.isArray(asks)) bad('text');
  const isSaved = state !== null && state.length <= LIMITS.state;
  return {
    tree: readTree(tree),
    state: isSaved ? state : null,
    lossy: !isSaved || lossy !== false,
    asks: asks
      .filter((ask) => typeof ask === 'string')
      .slice(-1)
      .map((ask: string) => visibleText(ask, LIMITS.ask))
      .filter((ask) => ask !== ''),
  };
};

export const readResult = (text: string): Result => {
  if (text.length > LIMITS.drawing + LIMITS.state) {
    return failed('The drawing is too large');
  }
  try {
    const answer: unknown = JSON.parse(text);
    if (!isObject(answer)) bad('answer');
    const { drawing, error } = answer;
    if (drawing === undefined && error === undefined) bad('answer');
    const result: Result = {};
    if (error !== undefined) {
      if (!isObject(error)) bad('error');
      const code = String(error.code);
      result.error = {
        code: (CODES.has(code) ? code : 'render') as Failure['code'],
        message: visibleText(String(error.message), 500),
      };
    }
    if (drawing !== undefined) result.drawing = readDrawing(drawing);
    return result;
  } catch (error) {
    // Anything else is a mistake of ours, or JSON that isn't JSON.
    if (error instanceof CheckError) return failed(error.message);
    return failed('The drawing could not be read');
  }
};
