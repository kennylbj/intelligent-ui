import {
  Component,
  type ComponentType,
  createElement,
  Fragment,
  type ReactNode,
  useEffect,
} from 'react';
import { LIMITS } from '../core/limits.js';
import type { Element, Node, Value } from '../core/protocol.js';
import { type KitSpec, type PropKind, propKinds } from '../core/spec.js';
import type { Kit } from '../kit/defineKit.js';

export interface Target {
  kit: Kit;
  /** Runs a handler of the program; `click` when a user pressed something. */
  call: (handler: string, args: Value[], click: boolean) => Promise<void>;
  onCrash: (component: string, error: unknown) => void;
}

/** One pass over a drawing. */
interface Pass extends Target {
  /** How much may still be drawn. */
  left: number;
}

/** HTML tags for text. They are drawn without any attributes. */
const TAGS = new Set(
  'div span p strong b em i u s small sub sup code pre blockquote ul ol li h1 h2 h3 h4 h5 h6 br hr table thead tbody tr th td'.split(
    ' ',
  ),
);
const EMPTY = new Set(['br', 'hr']);
const WRAPPED = { whiteSpace: 'pre-wrap' } as const;

const kindsOfKit = new WeakMap<
  KitSpec,
  Map<string, ReadonlyMap<string, PropKind>>
>();

const kindsOf = (spec: KitSpec, name: string) => {
  let kinds = kindsOfKit.get(spec);
  if (!kinds) {
    kinds = new Map(
      Object.entries(spec).map(([key, component]) => [
        key,
        propKinds(component),
      ]),
    );
    kindsOfKit.set(spec, kinds);
  }
  return kinds.get(name);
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

/** Data for a component. Elements in it are drawn; nothing in it can run. */
const readData = (value: Value, key: string, pass: Pass): unknown => {
  if (typeof value !== 'object' || value === null) return value;
  if (Array.isArray(value)) {
    return value.map((item, i) => readData(item, String(i), pass));
  }
  if ('$el' in value) {
    return drawNode(value.$el as unknown as Element, key, pass);
  }
  return Object.fromEntries(
    Object.entries(value).map(([name, item]) => [
      name,
      readData(item, name, pass),
    ]),
  );
};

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
  if (kind === 'data') {
    return handler === undefined ? readData(value, name, pass) : undefined;
  }
  if (typeof handler !== 'string') return undefined;
  return (...args: unknown[]) =>
    pass.call(
      handler,
      args.map((arg) => toValue(arg) ?? null),
      kind === 'action',
    );
};

const drawNode = (node: Node, key: string, pass: Pass): ReactNode => {
  if (typeof node === 'string') return node;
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

  const { kit, onCrash } = pass;
  const kinds = kindsOf(kit.spec, type);
  if (!kinds) return createElement(Fragment, { key }, ...drawChildren());

  // Before the children, so that what is left out is always the end.
  if (pass.left < 0) return null;
  pass.left -= kit.sizes[type]?.(props) ?? LIMITS.defaultSize;
  if (pass.left < 0) return <TooMuch key={key} name={type} onCrash={onCrash} />;

  const known: Record<string, unknown> = {};
  for (const [name, kind] of kinds) {
    if (Object.hasOwn(props, name)) {
      const value = readProp(props[name] as Value, kind, name, pass);
      if (value !== undefined) known[name] = value;
    }
  }
  return (
    <Boundary key={key} name={type} onCrash={onCrash}>
      {createElement(
        kit.components[type] as ComponentType<any>,
        known,
        ...drawChildren(),
      )}
    </Boundary>
  );
};

/** Turns a drawing into React elements, from known components only. */
export const drawTree = (tree: Node, target: Target): ReactNode =>
  drawNode(tree, 'root', { ...target, left: LIMITS.size });

/** Nothing to see yet, such as a layout whose content hasn't arrived. */
export const isBlank = (node: Node): boolean =>
  typeof node === 'string'
    ? node.trim() === ''
    : Object.keys(node.p ?? {}).length === 0 && (node.c ?? []).every(isBlank);
