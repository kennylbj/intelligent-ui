import { zh } from './locale/zh/names.js';

/**
 * Number and date formatting. QuickJS has no `Intl`, and its own
 * `toLocaleString` returns `84967.25726032555` where a browser shows
 * `84,967.257`.
 *
 * This covers what programs written for a small UI use: grouping, digits,
 * percent, currency and the common date parts. Output follows Chinese
 * conventions; numbers read the same in English.
 */
interface NumberOptions {
  style?: string;
  currency?: string;
  notation?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  minimumIntegerDigits?: number;
  useGrouping?: boolean | string;
  signDisplay?: string;
}

interface DateOptions {
  year?: string;
  month?: string;
  day?: string;
  weekday?: string;
  hour?: string;
  minute?: string;
  second?: string;
  hour12?: boolean;
  dateStyle?: string;
  timeStyle?: string;
}

const SYMBOLS: Record<string, string> = {
  CNY: '\u00a5',
  USD: 'US$',
  EUR: '\u20ac',
  GBP: '\u00a3',
  JPY: 'JP\u00a5',
  HKD: 'HK$',
};

/** Rounds half away from zero, on the decimal digits a person would see. */
const toDigits = (value: number, digits: number): string => {
  if (value >= 1e21) {
    // Printed with an exponent from here on.
    const [digit = '', zeros] = String(value).split('e+');
    const whole = digit.replace('.', '').padEnd(Number(zeros) + 1, '0');
    return `${whole}.${'0'.repeat(digits)}`;
  }
  const shifted = Number(`${value}e${digits}`);
  // Very small values are printed with an exponent and can't be shifted.
  if (!Number.isFinite(shifted)) return value.toFixed(Math.min(digits, 100));
  return (Math.round(shifted) / 10 ** digits).toFixed(digits);
};

const fractionDigits = (options: NumberOptions): [number, number] => {
  const usual: [number, number] =
    options.style === 'currency'
      ? [2, 2]
      : options.style === 'percent' || options.notation === 'compact'
        ? [0, 0]
        : [0, 3];
  const { minimumFractionDigits: min, maximumFractionDigits: max } = options;
  if (min === undefined && max === undefined) return usual;
  if (max === undefined) return [min ?? 0, Math.max(usual[1], min ?? 0)];
  if (min === undefined) return [Math.min(usual[0], max), max];
  if (min > max) throw new RangeError('maximumFractionDigits is out of range');
  return [min, max];
};

export const formatNumber = (
  input: number,
  options: NumberOptions = {},
): string => {
  let value = Math.abs(input);
  let unit = '';
  if (options.style === 'percent') {
    // Without the tail of 0.07 * 100 = 7.000000000000001.
    if (Number.isFinite(value)) value = Number(toDigits(value * 100, 10));
    unit = '%';
  } else if (options.notation === 'compact') {
    if (value >= 1e8) [value, unit] = [value / 1e8, zh.hundredMillion];
    else if (value >= 1e4) [value, unit] = [value / 1e4, zh.tenThousand];
  }

  let text = Number.isNaN(value) ? 'NaN' : '\u221e';
  if (Number.isFinite(value)) {
    const [min, max] = fractionDigits(options);
    let [whole = '0', fraction = ''] = toDigits(value, max).split('.');
    while (fraction.length > min && fraction.endsWith('0')) {
      fraction = fraction.slice(0, -1);
    }
    whole = whole.padStart(options.minimumIntegerDigits ?? 1, '0');
    if (options.useGrouping !== false && options.notation !== 'compact') {
      whole = whole.replace(/\B(?=(\d{3})+$)/g, ',');
    }
    text = fraction ? `${whole}.${fraction}` : whole;
  }

  const zero = !/[1-9\u221e]/.test(text);
  const negative = input < 0 || Object.is(input, -0);
  const show = options.signDisplay ?? 'auto';
  const signed = show !== 'never' && !(show === 'exceptZero' && zero);
  const plus = show === 'always' || show === 'exceptZero';
  const sign = signed ? (negative ? '-' : plus ? '+' : '') : '';
  const currency =
    options.style === 'currency' ? (options.currency ?? '').toUpperCase() : '';
  const symbol = currency && (SYMBOLS[currency] ?? `${currency}\u00a0`);
  return `${sign}${symbol}${text}${unit}`;
};

const two = (value: number): string => String(value).padStart(2, '0');

const pad = (value: number, style?: string): string =>
  style === '2-digit' ? two(value) : String(value);

const DATE_PARTS = ['year', 'month', 'day', 'weekday'] as const;
const TIME_PARTS = ['hour', 'minute', 'second'] as const;

const formatDatePart = (date: Date, options: DateOptions): string => {
  const words = options.month === 'long' || options.month === 'short';
  const year =
    options.year &&
    (options.year === '2-digit'
      ? two(date.getFullYear() % 100)
      : String(date.getFullYear()));
  const month = options.month && pad(date.getMonth() + 1, options.month);
  const day = options.day && pad(date.getDate(), options.day);

  let text: string;
  if (words) {
    text = [
      year && `${year}${zh.year}`,
      month && `${month}${zh.month}`,
      day && `${day}${zh.day}`,
    ]
      .filter(Boolean)
      .join('');
  } else if (year && month && !day) {
    text = `${year}${zh.year}${month}${zh.month}`;
  } else {
    const parts = [year, month, day].filter(Boolean);
    const single = parts.length === 1;
    text = parts.join('/');
    if (single && year) text += zh.year;
    if (single && month) text += zh.month;
    if (single && day) text += zh.day;
  }
  if (options.weekday) {
    const prefix = options.weekday === 'long' ? zh.weekday : zh.weekdayShort;
    text += `${prefix}${zh.weekdays[date.getDay()]}`;
  }
  return text;
};

const formatTimePart = (date: Date, options: DateOptions): string => {
  const parts: string[] = [];
  if (options.hour) parts.push(two(date.getHours()));
  if (options.minute) {
    parts.push(
      options.hour || options.second
        ? two(date.getMinutes())
        : String(date.getMinutes()),
    );
  }
  if (options.second) {
    parts.push(
      options.minute ? two(date.getSeconds()) : String(date.getSeconds()),
    );
  }
  return parts.join(':');
};

const STYLES: Record<string, DateOptions> = {
  full: { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' },
  long: { year: 'numeric', month: 'long', day: 'numeric' },
  medium: { year: 'numeric', month: 'long', day: 'numeric' },
  short: { year: 'numeric', month: 'numeric', day: 'numeric' },
};

const DATE: DateOptions = { year: 'numeric', month: 'numeric', day: 'numeric' };
const TIME: DateOptions = {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
};

export const formatDate = (
  date: Date,
  options: DateOptions = {},
  defaults: 'date' | 'time' | 'both' = 'date',
): string => {
  if (Number.isNaN(date.getTime())) return 'Invalid Date';
  let wanted: DateOptions = options;
  if (options.dateStyle || options.timeStyle) {
    wanted = {
      ...(options.dateStyle ? STYLES[options.dateStyle] : {}),
      ...(options.timeStyle
        ? options.timeStyle === 'short'
          ? { hour: '2-digit', minute: '2-digit' }
          : TIME
        : {}),
    };
  } else {
    const hasDate = DATE_PARTS.some((part) => options[part]);
    const hasTime = TIME_PARTS.some((part) => options[part]);
    if (defaults === 'both') {
      if (!hasDate && !hasTime) wanted = { ...DATE, ...TIME, ...options };
    } else if (defaults === 'date' && !hasDate) {
      wanted = { ...DATE, ...options };
    } else if (defaults === 'time' && !hasTime) {
      wanted = { ...TIME, ...options };
    }
  }
  return [formatDatePart(date, wanted), formatTimePart(date, wanted)]
    .filter(Boolean)
    .join(' ');
};

/** Adds `Intl` and the `toLocaleString` family to the sandbox. */
export const installFormatting = (): void => {
  const define = (target: object, name: string, value: unknown) =>
    Object.defineProperty(target, name, {
      value,
      writable: true,
      configurable: true,
    });

  define(
    Number.prototype,
    'toLocaleString',
    function (this: number, _: unknown, options?: NumberOptions) {
      return formatNumber(Number(this), options);
    },
  );
  for (const [name, defaults] of [
    ['toLocaleDateString', 'date'],
    ['toLocaleTimeString', 'time'],
    ['toLocaleString', 'both'],
  ] as const) {
    define(
      Date.prototype,
      name,
      function (this: Date, _: unknown, options?: DateOptions) {
        return formatDate(this, options, defaults);
      },
    );
  }

  class NumberFormat {
    format: (value: number) => string;
    constructor(_?: unknown, options?: NumberOptions) {
      this.format = (value) => formatNumber(Number(value), options);
    }
  }
  class DateTimeFormat {
    format: (value?: Date | number) => string;
    constructor(_?: unknown, options?: DateOptions) {
      this.format = (value = Date.now()) =>
        formatDate(new Date(value), options);
    }
  }
  define(globalThis, 'Intl', { NumberFormat, DateTimeFormat });
};
