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
  if (value === null || value === undefined || value === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

export const toList = <Item>(value: readonly Item[] | unknown): Item[] =>
  Array.isArray(value) ? value : [];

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
      : value.map((item) => String(toNode(item))).join(', ');
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
};

/** Text that is optional, or given as children by mistake. */
export const toText = (value: unknown, children?: ReactNode): ReactNode =>
  value === undefined || value === null ? children : toNode(value);

export const oneOf = <Word extends string>(
  value: unknown,
  words: readonly Word[],
): Word | undefined => words.find((word) => word === value);
