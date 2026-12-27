/**
 * One component as the model sees it. Prop types are short strings, so a single
 * object writes the guide, filters the props and gives the TypeScript types.
 *
 * Prop types:
 * - `string`, `number`, `boolean`, `number|string`, `string[]`, `object[]`
 * - `{key,title}[]`, `{value,label}[]`, `{title,description?}[]`
 * - `"a"|"b"`: one of these words
 * - `action`: a function the user runs by clicking
 * - `children`: nested content
 * - `bind:<type>`: a value the user can change; adds `onChange(value)`
 *
 * A trailing `?` makes the prop optional.
 */
export interface ComponentSpec {
  /** What the component is for, in the language of the guide. */
  readonly about: string;
  readonly props: Readonly<Record<string, string>>;
  /**
   * Props that are drawn but left out of the guide, for spellings that models
   * use without being told about them.
   */
  readonly accepts?: Readonly<Record<string, string>>;
}

export type KitSpec = Readonly<Record<string, ComponentSpec>>;

/** Keeps the exact prop strings in the type, which the prop types are read from. */
export const defineSpec = <const S extends KitSpec>(spec: S): S => spec;

const BIND = 'bind:';

/** How the renderer treats each prop of a component. */
export type PropKind = 'data' | 'action' | 'change';

/** The props a component may receive. Everything else is dropped. */
export const propKinds = (
  spec: ComponentSpec,
): ReadonlyMap<string, PropKind> => {
  const kinds = new Map<string, PropKind>();
  for (const [name, type] of Object.entries({
    ...spec.accepts,
    ...spec.props,
  })) {
    if (type === 'children') continue;
    kinds.set(name, type.replace(/\?$/, '') === 'action' ? 'action' : 'data');
    if (type.startsWith(BIND)) kinds.set('onChange', 'change');
  }
  return kinds;
};

const writeType = (type: string): string =>
  type
    .replace(/\?$/, '')
    .replace(BIND, '')
    .replaceAll('"', "'")
    .replace(/^action$/, '() => void');

/** The props of one component as the guide lists them. */
export const writeProps = (spec: ComponentSpec): string[] => {
  const props = Object.entries(spec.props).filter(
    ([, type]) => type !== 'children',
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
  Object.values(spec.props).includes('children');
