import { Children, isValidElement, type ReactNode } from 'react';
import { cutText } from '../core/text.js';
import type { PropsOf } from '../kit/defineKit.js';
import type { Words } from './locale/words.js';
import { MOST } from './sizes.js';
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

const hasElement = (value: unknown): boolean =>
  isValidElement(value) || (Array.isArray(value) && value.some(hasElement));

/** The page lays out every letter, so texts in small places are kept short. */
const cut = (value: ReactNode, length: number): ReactNode =>
  typeof value === 'string' && value.length > length
    ? `${value.slice(0, length)}\u2026`
    : value;

/** The functions whose result may hold a word of our own. */
export const createReader = (words: Words) => {
  /**
   * A key figure. Numbers are rounded to two decimals, and small ones to two
   * digits: a rate of 0.0125 isn't 0.01.
   */
  const toFigure = (value: unknown): string => {
    if (typeof value !== 'number') {
      const written = toPlain(toLabel(value)) || '\u2014';
      // Programs write `total.toFixed(2)`. A year has no decimals, but a month.
      const isMonth = /^(19|20)\d\d\.(0?[1-9]|1[0-2])$/.test(written);
      return /^-?\d+\.\d+$/.test(written) && !isMonth
        ? written.replace(/\B(?=(\d{3})+\.)/g, ',')
        : written;
    }
    // 19.9 * 3 is 59.699999999999996, and 0.1 + 0.2 - 0.3 isn't quite 0.
    const number = Number(value.toFixed(10)) + 0;
    if (!Number.isFinite(number)) return '\u2014';
    if (Number.isInteger(number)) return number.toLocaleString('en-US');
    return number.toLocaleString(
      'en-US',
      Math.abs(number) < 0.1
        ? { maximumSignificantDigits: 2 }
        : { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    );
  };

  /** Any value as something React can draw. */
  const toNode = (value: unknown): ReactNode => {
    if (value === null || value === undefined) return '\u2014';
    if (typeof value === 'boolean') return value ? words.yes : words.no;
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return '\u2014';
      return Number.isInteger(value) ? value : Number(value.toFixed(4));
    }
    if (isValidElement(value)) return value;
    if (Array.isArray(value)) {
      return hasElement(value)
        ? Children.toArray(value.map(toItem))
        : value.map((item) => toPlain(toNode(item))).join(', ');
    }
    return toPlain(value);
  };

  /** A part of a list with elements, such as the tags and words in a cell. */
  const toItem = (value: unknown): ReactNode => {
    if (isValidElement(value)) return value;
    if (Array.isArray(value)) return value.map(toItem);
    // As in React, nothing is drawn for `isLate && <Tag />`.
    if (value === null || typeof value === 'boolean') return null;
    return toPlain(toNode(value));
  };

  /** Text that is optional, or given as children by mistake. */
  const toText = (value: unknown, children?: ReactNode): ReactNode => {
    if (value === undefined || value === null) return children;
    const node = toNode(value);
    return typeof node === 'string' ? cutText(node) : node;
  };

  /** A title, a label, a unit: anything that should fit on a line. */
  const toLabel = (value: unknown, children?: ReactNode): ReactNode =>
    cut(toText(value, children), MOST.label);

  /** What a table shows in one cell. */
  const toCell = (value: unknown, most: number = MOST.cell): ReactNode => {
    const node = toNode(value);
    if (!Array.isArray(node)) return cut(node, most);
    let left = most;
    return node.map((item) => {
      if (typeof item !== 'string') return item;
      const room = left;
      left -= item.length;
      return room > 0 ? cut(item, room) : null;
    });
  };

  return { words, toFigure, toNode, toText, toLabel, toCell };
};

export type Reader = ReturnType<typeof createReader>;

export const oneOf = <Word extends string>(
  value: unknown,
  words: readonly Word[],
): Word | undefined => words.find((word) => word === value);

/** What a colour stands for, by any of the names that programs use. */
export const toTone = (value: unknown) =>
  value === 'danger'
    ? 'error'
    : oneOf(value, ['info', 'success', 'warning', 'error']);
