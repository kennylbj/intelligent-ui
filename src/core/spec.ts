/** Types of values that a prop can hold. */
export type ValueType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'number|string'
  | 'string[]'
  | 'object[]'
  | '{key,title}[]'
  | '{value,label}[]'
  | '{title,description?}[]';

type Bare = ValueType | `"${string}"`;

export type PropType =
  `${Bare | `bind:${Bare}` | 'action' | 'move' | 'children'}${'' | '?'}`;

/**
 * One component as the model sees it. Prop types are short strings, so a single
 * object writes the guide, filters the props and gives the TypeScript types.
 *
 * Prop types:
 * - `string`, `number`, `boolean`, `number|string`, `string[]`
 * - `{key,title}[]`, `{value,label}[]`, `{title,description?}[]`
 * - `object[]`: rows with any fields. Only here can a value be an element
 * - `"a"|"b"`: one of these words
 * - `action`: a function the user runs by clicking
 * - `move`: a function that gets `{ x, y }` while the user drags something
 * - `children`: nested content
 * - `bind:<type>`: a value the user can change; adds `onChange(value)`
 *
 * A trailing `?` makes the prop optional.
 */
export interface ComponentSpec {
  /** What the component is for, in the language of the guide. */
  readonly about: string;
  readonly props: Readonly<Record<string, PropType>>;
  /**
   * Props that are drawn but left out of the guide, for spellings that models
   * use without being told about them.
   */
  readonly accepts?: Readonly<Record<string, PropType>>;
}

export type KitSpec = Readonly<Record<string, ComponentSpec>>;

/** Keeps the exact prop strings in the type, which the prop types are read from. */
export const defineSpec = <const S extends KitSpec>(spec: S): S => spec;

const BIND = 'bind:';

const bare = (type: string): string => type.replace(/\?$/, '');

/**
 * How the renderer treats each prop of a component. `text` and `data` hold no
 * elements: one that a program puts there becomes its text, which is made of
 * its own `text` props. `rows` may hold some.
 */
export type PropKind = 'text' | 'data' | 'rows' | 'action' | 'change';

const KINDS: Readonly<Record<string, PropKind | null | undefined>> = {
  children: null,
  action: 'action',
  move: 'change',
  'object[]': 'rows',
  string: 'text',
  'number|string': 'text',
};

/** The props a component may receive. Everything else is dropped. */
export const propKinds = (
  spec: ComponentSpec,
): ReadonlyMap<string, PropKind> => {
  const kinds = new Map<string, PropKind>();
  for (const [name, type] of Object.entries({
    ...spec.accepts,
    ...spec.props,
  })) {
    const kind = KINDS[bare(type).replace(BIND, '')];
    if (kind === null) continue;
    kinds.set(name, kind ?? 'data');
    if (type.startsWith(BIND)) kinds.set('onChange', 'change');
  }
  return kinds;
};

const writeType = (type: string): string =>
  bare(type)
    .replace(BIND, '')
    .replaceAll('"', "'")
    .replace(/^action$/, '() => void')
    .replace(/^move$/, '({ x, y }) => void');

/** The props of one component as the guide lists them. */
export const writeProps = (spec: ComponentSpec): string[] => {
  const props = Object.entries(spec.props).filter(
    ([, type]) => bare(type) !== 'children',
  );
  const lines = props.map(
    ([name, type]) =>
      `${name}${type.endsWith('?') ? '?' : ''}: ${writeType(type)}`,
  );
  if (props.some(([, type]) => type.startsWith(BIND))) {
    lines.push('onChange: (value) => void');
  }
  return lines;
};

export const hasChildren = (spec: ComponentSpec): boolean =>
  Object.values(spec.props).some((type) => bare(type) === 'children');
