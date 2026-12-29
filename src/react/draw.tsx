import {
  Component,
  type ComponentType,
  createElement,
  Fragment,
  type ReactNode,
  useEffect,
  useState,
} from 'react';
import { LIMITS } from '../core/limits.js';
import type { Element, Node, Value } from '../core/protocol.js';
import {
  hasChildren,
  type KitSpec,
  type PropKind,
  propKinds,
} from '../core/spec.js';
import { cutText, lettersIn } from '../core/text.js';
import type { Kit } from '../kit/defineKit.js';
import {
  type Colors,
  isSvg,
  readAttributes,
  readColors,
  readLook,
  sizeOfSvg,
} from './svg.js';

export interface Target {
  kit: Kit;
  /** Comes before every id in an SVG, so that no other UI has the same one. */
  scope: string;
  /** Runs a handler of the program; `click` when a user pressed something. */
  call: (handler: string, args: Value[], click: boolean) => Promise<unknown>;
  onCrash: (component: string, error: unknown) => void;
}

/** One pass over a drawing. */
interface Pass extends Target {
  target: Target;
  /** How much may still be drawn. */
  left: number;
  /** Inside an `<svg>`, where other tags are allowed. */
  isInSvg: boolean;
}

/**
 * What became of an element. A drawing shares its unchanged elements with the
 * one before (see `share`), and React skips what is the same object.
 */
interface Drawn {
  target: Target;
  /** The same tag can be a shape inside of a picture, and nothing outside. */
  isInSvg: boolean;
  size: number;
  result: ReactNode;
}
const drawnOf = new WeakMap<Element, Drawn>();

/** HTML tags for text. They are drawn without any attributes. */
const TAGS = new Set(
  'div span p strong b em i u s small sub sup code pre blockquote ul ol li h1 h2 h3 h4 h5 h6 br hr table thead tbody tr th td'.split(
    ' ',
  ),
);
const EMPTY = new Set(['br', 'hr']);
/** Those that stand in a line. The others have lines of their own. */
const INLINE = new Set('span strong b em i u s small sub sup code'.split(' '));
const WRAPPED = { whiteSpace: 'pre-wrap' } as const;

interface Known {
  kinds: ReadonlyMap<string, PropKind>;
  /** Takes nested content. */
  nests: boolean;
}

const knownOfKit = new WeakMap<KitSpec, Map<string, Known>>();

const lookUp = (spec: KitSpec, name: string): Known | undefined => {
  let known = knownOfKit.get(spec);
  if (!known) {
    known = new Map(
      Object.entries(spec).map(([key, component]) => [
        key,
        { kinds: propKinds(component), nests: hasChildren(component) },
      ]),
    );
    knownOfKit.set(spec, known);
  }
  return known.get(name);
};

/** What a component passed to a handler, without events and other objects. */
const toValue = (value: unknown, depth = 0): Value | undefined => {
  if (value === null) return null;
  switch (typeof value) {
    case 'string':
    case 'number':
    case 'boolean':
      return value;
    case 'object':
      break;
    default:
      return undefined;
  }
  if (depth > 4) return undefined;
  if (Array.isArray(value)) {
    return value.map((item) => toValue(item, depth + 1) ?? null);
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return undefined;
  const data: Record<string, Value> = {};
  for (const [key, item] of Object.entries(value)) {
    const copy = toValue(item, depth + 1);
    if (copy !== undefined) data[key] = copy;
  }
  return data;
};

interface BoundaryProps {
  name: string;
  onCrash: Target['onCrash'];
  children: ReactNode;
}

/** One broken component is left out; the rest of the UI stays. */
export class Boundary extends Component<
  BoundaryProps,
  { crashed: boolean; children: ReactNode }
> {
  override state = { crashed: false, children: this.props.children };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  // A new drawing is a new chance.
  static getDerivedStateFromProps(
    { children }: { children: ReactNode },
    state: { children: ReactNode },
  ) {
    return children === state.children ? null : { crashed: false, children };
  }

  override componentDidCatch(error: unknown) {
    this.props.onCrash(this.props.name, error);
  }

  override render() {
    return this.state.crashed ? null : this.props.children;
  }
}

/** Stands for the first component for which there is no room. */
const TooMuch = ({
  name,
  onCrash,
}: Pick<BoundaryProps, 'name' | 'onCrash'>) => {
  // After every drawing: what an earlier one reported is forgotten.
  useEffect(() => onCrash(name, new Error('There is too much to draw')));
  return null;
};

/**
 * An `<svg>`. Once it has shown a colour of its own, it stays on white: a spark
 * that comes and goes must not change what is behind it.
 */
const Picture = ({
  given,
  colors: { theme, own },
  children,
}: {
  given: Record<string, unknown>;
  colors: Colors;
  children: ReactNode[];
}) => {
  const [wasOwn, setWasOwn] = useState(own);
  if (own && !wasOwn) setWasOwn(true);
  const look = readLook(given, { theme, own: own || wasOwn });
  return createElement('svg', look, ...children);
};

/** The text of nodes, for places that take nothing else. */
const textOf = (nodes: readonly Node[], spec: KitSpec): string => {
  const pieces: string[] = [];
  const add = (piece: string) => {
    if (piece) pieces.push(piece);
  };
  /** Keeps what follows apart from the text so far. */
  const part = (by: ' ' | '\n') => {
    const last = pieces.at(-1)?.at(-1) ?? '\n';
    if (by === ' ' ? /\S/.test(last) : last !== '\n') add(by);
  };
  const readValue = (value: Value | undefined): void => {
    if (typeof value === 'string' || typeof value === 'number') {
      part(' ');
      add(String(value));
    } else if (Array.isArray(value)) {
      value.forEach(readValue);
    } else if (value && typeof value === 'object' && '$el' in value) {
      read(value.$el as unknown as Element);
    }
  };
  const read = (node: Node): void => {
    if (typeof node === 'string') {
      add(node);
      return;
    }
    const { t: type, p: props = {}, c: children = [] } = node;
    const isBlock = TAGS.has(type) && type !== 'br' && !INLINE.has(type);
    if (type === 'br') add('\n');
    if (isBlock) part('\n');
    const kinds = [...(lookUp(spec, type)?.kinds ?? [])];
    // What a table or a chart shows can't be told in a line.
    if (!kinds.some(([, kind]) => kind === 'rows')) {
      for (const [name, kind] of kinds) {
        if (kind === 'text') readValue(props[name]);
      }
    }
    if (kinds.length > 0 && children.length > 0) part(' ');
    children.forEach(read);
    if (isBlock) part('\n');
  };
  nodes.forEach(read);
  return cutText(pieces.join('').replace(/\n$/, ''));
};

/** Data for a component. Nothing in it can run. */
const readData = (
  value: Value,
  key: string,
  drawElement: (element: Element, key: string) => ReactNode,
): unknown => {
  if (typeof value !== 'object' || value === null) return value;
  const read = (item: Value, name: string) => readData(item, name, drawElement);
  if (Array.isArray(value)) {
    return value.map((item, i) => read(item, String(i)));
  }
  if ('$el' in value) return drawElement(value.$el as unknown as Element, key);
  return Object.fromEntries(
    Object.entries(value).map(([name, item]) => [name, read(item, name)]),
  );
};

/** The click that an action already answered. */
let answered: Event | undefined;

/**
 * A function reaches a component only as a prop that is meant for one. Inside
 * data it could be anything, down to the `then` of a promise that React would
 * wait for.
 */
const readProp = (
  value: Value,
  kind: PropKind,
  name: string,
  pass: Pass,
): unknown => {
  const handler =
    typeof value === 'object' && value !== null && !Array.isArray(value)
      ? value.$fn
      : undefined;
  if (kind === 'text' || kind === 'data' || kind === 'rows') {
    if (handler !== undefined) return undefined;
    // An element is only drawn where a component expects one. Each place that
    // draws elements multiplies what a short program can put on the page.
    return readData(value, name, (element, key) =>
      kind === 'rows'
        ? drawNode(element, key, pass)
        : textOf([element], pass.kit.spec),
    );
  }
  if (typeof handler !== 'string') return undefined;
  const click = kind === 'action';
  return (...args: unknown[]) => {
    // One click runs one action: the innermost, which hears of it first.
    const { event } = globalThis;
    if (click && event && event === answered) return Promise.resolve();
    if (click) answered = event;
    const values = args.map((arg) => toValue(arg) ?? null);
    return pass.call(handler, values, click);
  };
};

const drawNode = (node: Node, key: string, pass: Pass): ReactNode => {
  // What is left out is always the end.
  if (pass.left < 0) return null;
  if (typeof node === 'string') return drawNew(node, key, pass);
  const before = drawnOf.get(node);
  const { left, target, isInSvg } = pass;
  if (
    before?.target === target &&
    before.isInSvg === isInSvg &&
    before.size <= left
  ) {
    pass.left -= before.size;
    return before.result;
  }
  const result = drawNew(node, key, pass);
  if (pass.left >= 0) {
    drawnOf.set(node, { target, isInSvg, size: left - pass.left, result });
  }
  return result;
};

const drawNew = (node: Node, key: string, pass: Pass): ReactNode => {
  const take = (size: number, name: string) => {
    pass.left -= size;
    return pass.left < 0 ? (
      <TooMuch key={key} name={name} onCrash={pass.onCrash} />
    ) : null;
  };
  if (typeof node === 'string') {
    return take(node.length / LIMITS.sizedText, 'text') ?? node;
  }
  const { t: type, p: props = {}, c: nodes = [] } = node;
  const drawChildren = () =>
    nodes.map((child) =>
      drawNode(child, typeof child === 'string' ? '' : child.k, pass),
    );
  if (TAGS.has(type)) {
    if (EMPTY.has(type)) return createElement(type, { key });
    const style = type === 'pre' ? WRAPPED : undefined;
    return createElement(type, { key, style }, ...drawChildren());
  }

  if (isSvg(type, pass.isInSvg)) {
    const end = take(sizeOfSvg(node), type);
    if (end) return end;
    const { isInSvg, scope } = pass;
    const given = readAttributes(node, isInSvg, scope);
    const click = readProp(props.onClick ?? null, 'action', 'onClick', pass);
    if (click) {
      given.onClick = () => void (click as () => unknown)();
      given.cursor ??= 'pointer';
    }
    pass.isInSvg = true;
    const children = drawChildren();
    pass.isInSvg = isInSvg;
    if (isInSvg) return createElement(type, { ...given, key }, ...children);
    return (
      <Picture key={key} given={given} colors={readColors(node)}>
        {children}
      </Picture>
    );
  }

  const { kit, onCrash } = pass;
  const known = lookUp(kit.spec, type);
  if (!known) return createElement(Fragment, { key }, ...drawChildren());

  // Some programs write a text between the tags that belongs into a prop.
  const text = known.nests ? '' : textOf(nodes, kit.spec);
  // A component shows no more than one text of each prop. The kit knows better
  // what becomes of the data of some.
  const sizeOf = kit.sizes[type];
  const letters = Object.values(props)
    .filter((prop) => !sizeOf || typeof prop === 'string')
    .map((prop) =>
      lettersIn(prop, (el) => textOf([el as Element], kit.spec).length),
    )
    .reduce((sum, some) => sum + Math.min(some, LIMITS.text), text.length);
  const size = sizeOf?.(props) ?? LIMITS.defaultSize;
  const end = take(size + letters / LIMITS.sizedText, type);
  if (end) return end;

  const given: Record<string, unknown> = {};
  for (const [name, kind] of known.kinds) {
    if (Object.hasOwn(props, name)) {
      const value = readProp(props[name] as Value, kind, name, pass);
      if (value !== undefined) given[name] = value;
    }
  }
  const children = known.nests ? drawChildren() : text ? [text] : [];
  return (
    <Boundary key={key} name={type} onCrash={onCrash}>
      {createElement(
        kit.components[type] as ComponentType<any>,
        given,
        ...children,
      )}
    </Boundary>
  );
};

/** Turns a drawing into React elements, from known components only. */
export const drawTree = (tree: Node, target: Target): ReactNode =>
  drawNode(tree, 'root', {
    ...target,
    target,
    left: LIMITS.size,
    isInSvg: false,
  });

/** Nothing to see yet, such as a layout whose content hasn't arrived. */
export const isBlank = (node: Node): boolean =>
  typeof node === 'string'
    ? node.trim() === ''
    : Object.keys(node.p ?? {}).length === 0 && (node.c ?? []).every(isBlank);
