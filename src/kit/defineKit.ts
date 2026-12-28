import type { ComponentType, ReactNode } from 'react';
import type { ComponentSpec, KitSpec, ValueType } from '../core/spec.js';

type Row = Record<string, any>;

// The second parameter keeps the recursion shallow, for long lists of words.
type Words<S, Found = never> = S extends `"${infer A}"|${infer Rest}`
  ? Words<Rest, Found | A>
  : S extends `"${infer A}"`
    ? Found | A
    : Found;

interface Values extends Record<ValueType, unknown> {
  string: string;
  number: number;
  boolean: boolean;
  'number|string': number | string;
  'string[]': string[];
  'object[]': Row[];
  '{key,title}[]': { key: string; title: string }[];
  '{value,label}[]': { value: string; label: string }[];
  '{title,description?}[]': { title: string; description?: string }[];
}

interface Named extends Values {
  action: () => void;
  move: (position: { x: number; y: number }) => void;
  children: ReactNode;
}

type TypeOf<S> = S extends keyof Named
  ? Named[S]
  : S extends `bind:${infer B}`
    ? TypeOf<B>
    : Words<S>;

type Required<S> = S extends `${string}?` | 'children' ? false : true;
type Bare<S> = S extends `${infer B}?` ? B : S;

type Declared<P> = {
  [K in keyof P as Required<P[K]> extends true ? K : never]: TypeOf<P[K]>;
} & {
  [K in keyof P as Required<P[K]> extends true ? never : K]?: TypeOf<
    Bare<P[K]>
  >;
};

type Bound<P> = {
  [K in keyof P]: P[K] extends `bind:${string}` ? TypeOf<Bare<P[K]>> : never;
}[keyof P];

type Change<P> = [Bound<P>] extends [never]
  ? unknown
  : { onChange: (value: Bound<P>) => void };

/** The React props that a component description stands for. */
export type PropsOf<C extends ComponentSpec> = Declared<C['props']> &
  Change<C['props']> &
  (C extends { accepts: infer A } ? Partial<Declared<A> & Change<A>> : unknown);

/** Tells from the props how many elements a component puts on the page. */
export type SizeOf = (props: Readonly<Record<string, unknown>>) => number;

export interface Kit {
  readonly spec: KitSpec;
  readonly components: Readonly<Record<string, ComponentType<any>>>;
  readonly sizes: Readonly<Record<string, SizeOf | undefined>>;
}

export interface TypedKit<S extends KitSpec> extends Kit {
  readonly spec: S;
  readonly components: {
    readonly [K in keyof S]: ComponentType<PropsOf<S[K]>>;
  };
}

/**
 * Joins component descriptions with the React components that draw them.
 *
 * `sizes` is for components that draw much from little, such as a table: a
 * program could otherwise keep the page busy for a long time.
 */
export const defineKit = <const S extends KitSpec>(
  spec: S,
  components: { readonly [K in keyof S]: ComponentType<PropsOf<S[K]>> },
  sizes: { readonly [K in keyof S]?: SizeOf } = {},
): TypedKit<S> => ({ spec, components, sizes });
