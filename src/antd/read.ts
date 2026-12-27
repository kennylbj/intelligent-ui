import { isValidElement, type ReactNode } from 'react';
import type { PropsOf } from '../kit/defineKit.js';
import { text } from './locale/zh/text.js';
import type { Spec } from './spec.js';

/** Props of one component of the kit. */
export type Props<Name extends keyof Spec> = PropsOf<Spec[Name]> & {
  children?: ReactNode;
};

/*
 * The types say what a program should pass. A model's program isn't type
 * checked, so every component reads its props through these functions.
 */

export const toNumber = (value: unknown): number | undefined => {
  if (value === null || typeof value === 'object' || value === '') {
    return undefined;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

export const toList = <Item>(
  value: readonly Item[] | unknown,
  most = Number.POSITIVE_INFINITY,
): Item[] => (Array.isArray(value) ? value.slice(0, most) : []);

/**
 * Any value as text. `String` would throw for an object that has something
 * odd in the place of `toString`.
 */
export const toPlain = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'object') return String(value);
  const json = JSON.stringify(value, (_, item) =>
    isValidElement(item) ? undefined : item,
  );
  return json ?? '';
};

/** Any value as something React can draw. */
export const toNode = (value: unknown): ReactNode => {
  if (value === null || value === undefined) return '\u2014';
  if (typeof value === 'boolean') return value ? text.yes : text.no;
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : Number(value.toFixed(4));
  }
  if (isValidElement(value)) return value;
  if (Array.isArray(value)) {
    return value.some((item) => isValidElement(item))
      ? value
      : value.map((item) => toPlain(toNode(item))).join(', ');
  }
  return toPlain(value);
};

/** Text that is optional, or given as children by mistake. */
export const toText = (value: unknown, children?: ReactNode): ReactNode =>
  value === undefined || value === null ? children : toNode(value);

/** The page lays out every letter, so texts in small places are kept short. */
const cut = (value: ReactNode, length: number): ReactNode =>
  typeof value === 'string' && value.length > length
    ? `${value.slice(0, length)}\u2026`
    : value;

/** A title, a label, a unit: anything that should fit on a line. */
export const toLabel = (value: unknown, children?: ReactNode): ReactNode =>
  cut(toText(value, children), 200);

/** What a table shows in one cell. */
export const toCell = (value: unknown): ReactNode => cut(toNode(value), 1000);

export const oneOf = <Word extends string>(
  value: unknown,
  words: readonly Word[],
): Word | undefined => words.find((word) => word === value);
