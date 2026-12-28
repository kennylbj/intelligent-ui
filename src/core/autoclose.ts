/*
 * Makes a program that is still being written drawable: cuts it at the last
 * complete element and closes everything that is open there.
 *
 * This is a scanner, not a parser. It only has to keep track of what is open,
 * and may be wrong about odd code: a result that doesn't compile is skipped,
 * and the finished source is never touched.
 */

import { LIMITS } from './limits.js';

type Open =
  /** `(`, `[` or `{` in code. `ternaries` counts `?` without their `:`. */
  | { kind: 'group'; open: string; ternaries: number }
  /** A template string; `${` opens a group on top of it. */
  | { kind: 'template' }
  /** Between `<Name` and its `>`. */
  | { kind: 'tag'; name: string }
  /** Between `<Name>` and `</Name>`. */
  | { kind: 'element'; name: string };

/**
 * What is open, from the inside out. Never changed once it is made, so that
 * remembering a place in the program costs nothing: this runs on the page's
 * thread, over text that may be written to slow it down.
 */
type Frame = Open & {
  outer: Frame | null;
  /** There is an element among the frames. */
  inElement: boolean;
  /** All frames can be closed, which is not so inside a tag or a template. */
  closable: boolean;
};

const push = (outer: Frame | null, open: Open): Frame => ({
  ...open,
  outer,
  inElement: (outer?.inElement ?? false) || open.kind === 'element',
  closable:
    (outer?.closable ?? true) &&
    (open.kind === 'element' || open.kind === 'group'),
});

const CLOSE: Record<string, string> = { '(': ')', '[': ']', '{': '}' };

/** After one of these, `<` starts an element and `/` a regular expression. */
const EXPRESSION_START =
  /(?:[(,=?:&|{[;>!~^%*+-]|=>|\breturn|\bdefault|\bcase|\btypeof)$/;

/** Enough to tell the longest of these words from the end of another one. */
const WORD = 12;

/** The start of a function that has no body yet. */
const HEADER =
  /^(?:export\s*$|export\s+d\w*\s*$|(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:function|class)\b)/;

const TAG = /<([A-Za-z][\w.]*)?(?=[\s/>{]|$)/y;

const endOfRegExp = (source: string, start: number): number => {
  let inClass = false;
  for (let i = start + 1; i < source.length; i++) {
    const char = source[i];
    if (char === '\n') return -1;
    if (char === '\\') i++;
    else if (char === '[') inClass = true;
    else if (char === ']') inClass = false;
    else if (char === '/' && !inClass) return i + 1;
  }
  return -1;
};

const endOfString = (source: string, start: number): number => {
  const quote = source[start];
  for (let i = start + 1; i < source.length; i++) {
    if (source[i] === '\\') i++;
    else if (source[i] === quote) return i + 1;
  }
  return -1;
};

const closeAll = (top: Frame): string => {
  let tail = '';
  for (let frame: Frame | null = top; frame; frame = frame.outer) {
    if (frame.kind === 'element') {
      tail += `</${frame.name}>`;
    } else if (frame.kind === 'group') {
      tail += ' : null'.repeat(frame.ternaries) + CLOSE[frame.open];
    }
  }
  return tail;
};

/**
 * Returns the source as it is when nothing is open, a closed version of it, or
 * null when there is nothing to draw yet.
 */
export const autoclose = (source: string): string | null => {
  if (source.length > LIMITS.source) return null;
  let top: Frame | null = null;
  /** The latest place where the program can be cut. */
  let drawable: { end: number; top: Frame } | null = null;
  /** The last characters of code, without spaces and comments. */
  let before = '';
  /** Where the last statement outside of everything starts, if it goes on. */
  let statement = -1;
  let i = 0;

  /** An element is complete, so there is something to draw. */
  let complete = false;

  const markDrawable = () => {
    complete = true;
    if (top?.inElement && top.closable) drawable = { end: i, top };
  };

  const openTag = (): boolean => {
    TAG.lastIndex = i;
    const match = TAG.exec(source);
    if (!match) return false;
    // `<T extends object>(x: T) => …` is a function.
    if (/^<\w+\s+extends\s/.test(source.slice(i, i + 80))) return false;
    top = push(top, { kind: 'tag', name: match[1] ?? '' });
    i += match[0].length;
    return true;
  };

  scan: while (i < source.length) {
    const char = source[i] as string;

    if (top?.kind === 'template') {
      if (char === '\\') {
        i += 2;
      } else if (char === '`') {
        top = top.outer;
        before = '`';
        i++;
      } else if (source.startsWith('${', i)) {
        top = push(top, { kind: 'group', open: '{', ternaries: 0 });
        before = '{';
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    if (top?.kind === 'element') {
      if (source.startsWith('</', i)) {
        const end = source.indexOf('>', i);
        if (end < 0) break;
        top = top.outer;
        i = end + 1;
        before = 'x';
        markDrawable();
      } else if (char === '<') {
        if (!openTag()) i++;
      } else if (char === '{') {
        top = push(top, { kind: 'group', open: '{', ternaries: 0 });
        before = '{';
        i++;
      } else {
        i++;
      }
      continue;
    }

    if (top?.kind === 'tag') {
      if (char === '"' || char === "'") {
        // JSX strings have no escapes.
        const end = source.indexOf(char, i + 1);
        if (end < 0) break;
        i = end + 1;
      } else if (char === '{') {
        top = push(top, { kind: 'group', open: '{', ternaries: 0 });
        before = '{';
        i++;
      } else if (source.startsWith('/>', i)) {
        top = top.outer;
        i += 2;
        before = 'x';
        markDrawable();
      } else if (char === '>') {
        top = push(top.outer, { kind: 'element', name: top.name });
        i++;
        before = 'x';
        markDrawable();
      } else {
        i++;
      }
      continue;
    }

    if (/\s/.test(char)) {
      i++;
      continue;
    }
    if (source.startsWith('//', i)) {
      const end = source.indexOf('\n', i);
      if (end < 0) break;
      i = end;
      continue;
    }
    if (source.startsWith('/*', i)) {
      const end = source.indexOf('*/', i + 2);
      if (end < 0) break;
      i = end + 2;
      continue;
    }

    if (!top && statement < 0) statement = i;
    const expression = () => before === '' || EXPRESSION_START.test(before);
    switch (char) {
      case '"':
      case "'": {
        const end = endOfString(source, i);
        if (end < 0) break scan;
        i = end;
        before = char;
        continue;
      }
      case '`':
        top = push(top, { kind: 'template' });
        i++;
        continue;
      case '/':
        if (expression()) {
          const end = endOfRegExp(source, i);
          if (end < 0) break scan;
          i = end;
          before = 'x';
          continue;
        }
        break;
      case '<':
        if (expression() && openTag()) continue;
        break;
      case '(':
      case '[':
      case '{':
        top = push(top, { kind: 'group', open: char, ternaries: 0 });
        break;
      case ')':
      case ']':
      case '}':
        top = (top as Frame | null)?.outer ?? null;
        i++;
        before = char;
        if (!top && char === '}') statement = -1;
        // `{expression}` between two tags is complete as well.
        if ((top as Frame | null)?.kind === 'element') markDrawable();
        continue;
      case '?':
        // `?.` and `??` are not the start of a choice.
        if (source[i + 1] === '?' || /^\?\.\D/.test(source.slice(i, i + 3))) {
          i += 2;
          before = '?';
          continue;
        }
        if (top?.kind === 'group') {
          top = { ...top, ternaries: top.ternaries + 1 };
        }
        break;
      case ':':
        if (top?.kind === 'group' && top.ternaries > 0) {
          top = { ...top, ternaries: top.ternaries - 1 };
        }
        break;
      case ';':
        if (!top) statement = -1;
        break;
    }

    // Words are kept whole, so that `return` can be told from `myreturn`.
    if (
      /[\w$]/.test(char) &&
      /[\w$]$/.test(before) &&
      /[\w$]/.test(source[i - 1] ?? '')
    ) {
      before = (before + char).slice(-WORD);
    } else {
      before = /[\w$]/.test(char) ? char : `${before.slice(-1)}${char}`;
    }
    i++;
  }

  if (complete && !top && i >= source.length) {
    // After a component that is finished, the next one has only begun.
    return statement >= 0 && HEADER.test(source.slice(statement))
      ? source.slice(0, statement)
      : source;
  }
  if (!drawable) return null;
  const cut = drawable as { end: number; top: Frame };
  return source.slice(0, cut.end) + closeAll(cut.top);
};
