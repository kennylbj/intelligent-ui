/*
 * Makes a program that is still being written drawable: cuts it at the last
 * complete element and closes everything that is open there.
 *
 * This is a scanner, not a parser. It only has to keep track of what is open,
 * and may be wrong about odd code: a result that doesn't compile is skipped,
 * and the finished source is never touched.
 */

type Frame =
  /** `(`, `[` or `{` in code. `ternaries` counts `?` without their `:`. */
  | { kind: 'group'; open: string; ternaries: number }
  /** A template string; `${` opens a group on top of it. */
  | { kind: 'template' }
  /** Between `<Name` and its `>`. */
  | { kind: 'tag'; name: string }
  /** Between `<Name>` and `</Name>`. */
  | { kind: 'element'; name: string };

const CLOSE: Record<string, string> = { '(': ')', '[': ']', '{': '}' };

/** After one of these, `<` starts an element and `/` a regular expression. */
const EXPRESSION_START =
  /(?:[(,=?:&|{[;>!~^%*+-]|=>|\breturn|\bdefault|\bcase|\btypeof)$/;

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

const closeAll = (frames: readonly Frame[]): string =>
  frames
    .toReversed()
    .map((frame) => {
      switch (frame.kind) {
        case 'element':
          return `</${frame.name}>`;
        case 'group':
          return ' : null'.repeat(frame.ternaries) + CLOSE[frame.open];
        default:
          return '';
      }
    })
    .join('');

/**
 * Returns the source as it is when nothing is open, a closed version of it, or
 * null when there is nothing to draw yet.
 */
export const autoclose = (source: string): string | null => {
  const frames: Frame[] = [];
  /** The latest place where the program can be cut, already closed. */
  let drawable: { end: number; tail: string } | null = null;
  /** Code before the current position, without spaces and comments. */
  let before = '';
  let i = 0;

  /** An element is complete, so there is something to draw. */
  let complete = false;

  const markDrawable = () => {
    complete = true;
    const inElement = frames.some((frame) => frame.kind === 'element');
    const closable = frames.every(
      (frame) => frame.kind === 'element' || frame.kind === 'group',
    );
    if (inElement && closable) {
      drawable = { end: i, tail: closeAll(frames) };
    }
  };

  const openTag = (): boolean => {
    TAG.lastIndex = i;
    const match = TAG.exec(source);
    if (!match) return false;
    frames.push({ kind: 'tag', name: match[1] ?? '' });
    i += match[0].length;
    return true;
  };

  scan: while (i < source.length) {
    const char = source[i] as string;
    const top = frames.at(-1);

    if (top?.kind === 'template') {
      if (char === '\\') {
        i += 2;
      } else if (char === '`') {
        frames.pop();
        before = '`';
        i++;
      } else if (source.startsWith('${', i)) {
        frames.push({ kind: 'group', open: '{', ternaries: 0 });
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
        frames.pop();
        i = end + 1;
        before = 'x';
        markDrawable();
      } else if (char === '<') {
        if (!openTag()) i++;
      } else if (char === '{') {
        frames.push({ kind: 'group', open: '{', ternaries: 0 });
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
        frames.push({ kind: 'group', open: '{', ternaries: 0 });
        before = '{';
        i++;
      } else if (source.startsWith('/>', i)) {
        frames.pop();
        i += 2;
        before = 'x';
        markDrawable();
      } else if (char === '>') {
        frames.pop();
        frames.push({ kind: 'element', name: top.name });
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

    const expression = before === '' || EXPRESSION_START.test(before);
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
        frames.push({ kind: 'template' });
        i++;
        continue;
      case '/':
        if (expression) {
          const end = endOfRegExp(source, i);
          if (end < 0) break scan;
          i = end;
          before = 'x';
          continue;
        }
        break;
      case '<':
        if (expression && openTag()) continue;
        break;
      case '(':
      case '[':
      case '{':
        frames.push({ kind: 'group', open: char, ternaries: 0 });
        break;
      case ')':
      case ']':
      case '}':
        frames.pop();
        i++;
        before = char;
        // `{expression}` between two tags is complete as well.
        if (frames.at(-1)?.kind === 'element') markDrawable();
        continue;
      case '?':
        // `?.` and `??` are not the start of a choice.
        if (source[i + 1] === '?' || /^\?\.\D/.test(source.slice(i, i + 3))) {
          i += 2;
          before = '?';
          continue;
        }
        if (top?.kind === 'group') top.ternaries++;
        break;
      case ':':
        if (top?.kind === 'group' && top.ternaries > 0) top.ternaries--;
        break;
    }

    // Words are kept whole, so that `return` can be told from `myreturn`.
    if (
      /[\w$]/.test(char) &&
      /[\w$]$/.test(before) &&
      /[\w$]/.test(source[i - 1] ?? '')
    ) {
      before += char;
    } else {
      before = /[\w$]/.test(char) ? char : `${before.slice(-1)}${char}`;
    }
    i++;
  }

  if (complete && frames.length === 0 && i >= source.length) return source;
  if (!drawable) return null;
  const { end, tail } = drawable as { end: number; tail: string };
  return source.slice(0, end) + tail;
};
