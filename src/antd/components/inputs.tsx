import {
  Button as AntButton,
  Checkbox as AntCheckbox,
  Segmented as AntSegmented,
  Select as AntSelect,
  Slider as AntSlider,
  Switch as AntSwitch,
  ConfigProvider,
  Flex,
  Input,
  InputNumber,
  type ThemeConfig,
  Typography,
  theme,
} from 'antd';
import { type ReactNode, useCallback, useId, useMemo, useState } from 'react';
import { cutText } from '../../core/text.js';
import { useDraft } from '../../kit/useDraft.js';
import { areAmounts, decimalsOf, groupDigits, splitUnit } from '../figures.js';
import { Box, isDark } from '../look.js';
import { type Props, toList, toNumber, toPlain } from '../read.js';
import { MOST } from '../sizes.js';
import { useReader } from '../useReader.js';
import { Break, Line } from './layout.js';

const WRAP = { whiteSpace: 'normal' } as const;

const Field = ({
  id,
  label,
  now,
  kind = '',
  children,
}: {
  id: string;
  label: ReactNode;
  /** The value, for a control that doesn't show it. */
  now?: ReactNode;
  kind?: string;
  children: ReactNode;
}) => (
  <>
    <Break to="fields" />
    <Box className={`iui-field ${kind}`}>
      <label className="iui-label" htmlFor={id} id={`${id}label`}>
        <span>{label}</span> {now && <span className="iui-now">{now}</span>}
      </label>
      {children}
    </Box>
  </>
);

/** Steps that reach every number that the program names: 0.1 for 3.6. */
const stepFor = (value: unknown, min: number, max: number): number => {
  const decimals = [toNumber(value) ?? 0, min, max].map((number) => {
    const length = decimalsOf(number);
    // With this many it was calculated, as 100 / 3.
    return length > 4 ? 2 : length;
  });
  // Between 0 and 1 there are no whole numbers.
  return 10 ** -Math.max(...decimals, max - min <= 1 ? 2 : 0);
};

export const Slider = (props: Props<'Slider'>) => {
  const { label, value, step, unit, onChange } = props;
  const min = toNumber(props.min) ?? 0;
  const max = toNumber(props.max) ?? 100;
  const id = useId();
  // Only once: the value has fewer decimals at some places of the slider.
  const [ownStep] = useState(() => stepFor(value, min, max));
  const [shown, send] = useDraft(toNumber(value), onChange);
  const { words, toLabel, toNode } = useReader();
  const { token } = theme.useToken();
  const look = useMemo<ThemeConfig>(
    () => ({
      components: {
        Slider: {
          trackBg: token.colorPrimary,
          trackHoverBg: token.colorPrimaryHover,
          railBg: token.colorFillSecondary,
          railHoverBg: token.colorFillSecondary,
          handleColor: token.colorPrimary,
          handleSize: 12,
          handleSizeHover: 14,
          controlSize: 12,
        },
      },
    }),
    [token.colorPrimary, token.colorPrimaryHover, token.colorFillSecondary],
  );
  const number = shown === undefined ? '' : String(toNode(shown));
  const [written, after] = splitUnit(
    areAmounts([min, max], [label]) ? groupDigits(number) : number,
    toPlain(toLabel(unit)),
  );
  return (
    <Field
      id={id}
      label={toLabel(label)}
      now={
        <>
          {written}
          {words.gap(after)}
          <span>{after}</span>
        </>
      }
    >
      <ConfigProvider theme={look}>
        <AntSlider
          ariaLabelledByForHandle={`${id}label`}
          min={min}
          max={max}
          step={toNumber(step) ?? ownStep}
          value={shown}
          onChange={(next) => send(next)}
          // As high as the other fields, with room for the handle at both ends.
          style={{ margin: 10 }}
        />
      </ConfigProvider>
    </Field>
  );
};

/** What a number field has in it, read as Ant Design does. */
const readTyped = (text: string) => Number(text.replace(/[^\w.-]+/g, ''));

export const NumberInput = (props: Props<'NumberInput'>) => {
  const { label, value, min, max, step, unit, onChange } = props;
  const id = useId();
  const current = toNumber(value);
  const least = toNumber(min);
  const most = toNumber(max);
  const [focused, setFocused] = useState(false);
  const { toLabel } = useReader();
  const [shown, send] = useDraft<number | undefined | null, number>(
    current,
    onChange,
  );
  const decimals = decimalsOf(toNumber(step) ?? 1);
  // Only once: a price may pass through 2000 on its way.
  const [isAmount] = useState(() =>
    areAmounts(
      [current, least, most].filter((number) => number !== undefined),
      [label],
    ),
  );
  // Must stay the same function while the user types: with another one, the
  // field writes its number anew, and `1.` becomes 1.
  const write = useCallback(
    (
      number: number | string | undefined,
      { userTyping, input }: { userTyping: boolean; input: string },
    ) => {
      const text = String(number ?? '');
      if (text === '') return '';
      if (userTyping && readTyped(input) === Number(text)) return input;
      const full =
        decimalsOf(text) < decimals ? Number(text).toFixed(decimals) : text;
      return isAmount ? groupDigits(full) : full;
    },
    [decimals, isAmount],
  );
  const [before, after] = splitUnit('0', toPlain(toLabel(unit)));
  // Even an empty text would take room.
  const sign = (text: string) =>
    text ? <span className="iui-unit">{text}</span> : undefined;
  return (
    <Field id={id} label={toLabel(label)}>
      <InputNumber
        id={id}
        min={least}
        max={most}
        step={toNumber(step)}
        prefix={sign(before.slice(0, -1))}
        suffix={sign(after)}
        formatter={write}
        // Cleared to type another number: the program gets 0 meanwhile, or the
        // nearest number allowed. The field shows it once the user leaves.
        value={shown === null && !focused ? current : shown}
        onChange={(next) =>
          next === null
            ? send(
                null,
                Math.min(
                  Math.max(0, least ?? 0),
                  most ?? Number.POSITIVE_INFINITY,
                ),
              )
            : send(next)
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ width: '100%' }}
      />
    </Field>
  );
};

/** Pixels that a few answers may take beside each other, and those of one. */
const CHOICES = { width: 320, most: 5, padding: 22 };

/** About the width of a text. It only decides how a list is drawn. */
const guessWidth = (text: string): number =>
  [...text].reduce((sum, letter) => sum + (letter > '\u2e80' ? 14 : 7), 0);

/** Whether a few short answers can all be in view, one click away. */
const areFew = (choices: { value: unknown; label: ReactNode }[]): boolean =>
  choices.length >= 2 &&
  choices.length <= CHOICES.most &&
  new Set(choices.map(({ value }) => toPlain(value))).size === choices.length &&
  choices.every(
    ({ value, label }) =>
      ['string', 'number'].includes(typeof value) &&
      ['string', 'number'].includes(typeof label) &&
      label !== '',
  ) &&
  choices.reduce(
    (sum, { label }) => sum + guessWidth(String(label)) + CHOICES.padding,
    0,
  ) <= CHOICES.width;

export const Select = ({
  label,
  value,
  options,
  onChange,
}: Props<'Select'>) => {
  const id = useId();
  const { token } = theme.useToken();
  const { toLabel } = useReader();
  const [shown, send] = useDraft(value, onChange);
  const choices = toList<Props<'Select'>['options'][number]>(options).map(
    (option) =>
      option !== null && typeof option === 'object'
        ? { value: option.value, label: toLabel(option.label ?? option.value) }
        : { value: option, label: toLabel(option) },
  );
  // The program may hold 10 where its option says '10'.
  const wanted = toPlain(shown);
  const chosen = choices.find((item) => toPlain(item.value) === wanted);
  // A value that isn't in the list can only be shown by a real list.
  if (areFew(choices) && (chosen || wanted === '')) {
    return (
      <Field id={id} label={toLabel(label)} kind="iui-choice">
        <AntSegmented
          name={id}
          aria-labelledby={`${id}label`}
          // Without a value it would choose the first one.
          value={chosen ? chosen.value : ''}
          onChange={(next) => send(next)}
          options={choices}
          style={{
            alignSelf: 'flex-start',
            maxWidth: '100%',
            // The colour of Ant Design is the one of a light panel.
            background: isDark(token.colorBgContainer)
              ? undefined
              : token.colorFillTertiary,
          }}
        />
      </Field>
    );
  }
  return (
    <Field id={id} label={toLabel(label)}>
      <AntSelect
        id={id}
        value={chosen ? chosen.value : wanted.slice(0, MOST.label) || undefined}
        onChange={(next) => send(next)}
        options={choices}
        // Long answers are read, not guessed from their first words.
        optionRender={({ label }) => <div style={WRAP}>{label}</div>}
        labelRender={({ label, value }) => (
          <div style={WRAP}>{label ?? value}</div>
        )}
        style={{ height: 'auto', minHeight: token.controlHeight }}
      />
    </Field>
  );
};

export const Switch = ({ label, value, onChange }: Props<'Switch'>) => {
  const id = useId();
  const { toLabel } = useReader();
  const [shown, send] = useDraft(Boolean(value), onChange);
  return (
    <Flex gap={8} align="center" className="iui-check">
      <AntSwitch
        id={id}
        size="small"
        checked={shown}
        onChange={(next) => send(next)}
      />
      <label htmlFor={id}>
        <Typography.Text>{toLabel(label)}</Typography.Text>
      </label>
    </Flex>
  );
};

export const Checkbox = ({ label, value, onChange }: Props<'Checkbox'>) => {
  const { toLabel } = useReader();
  const [shown, send] = useDraft(Boolean(value), onChange);
  return (
    <AntCheckbox
      className="iui-check"
      checked={shown}
      onChange={({ target }) => send(target.checked)}
    >
      {toLabel(label)}
    </AntCheckbox>
  );
};

export const TextInput = (props: Props<'TextInput'>) => {
  const { label, value, placeholder, onChange } = props;
  const id = useId();
  const { toLabel } = useReader();
  const [shown, send] = useDraft(cutText(toPlain(value)), onChange);
  return (
    <Field id={id} label={toLabel(label)} kind="iui-wide">
      <Input
        id={id}
        value={shown}
        placeholder={toPlain(placeholder).slice(0, 200) || undefined}
        onChange={({ target }) => send(target.value)}
      />
    </Field>
  );
};

export const Button = (props: Props<'Button'>) => {
  const { label, primary, onClick, children } = props;
  const { toLabel } = useReader();
  const { token } = theme.useToken();
  return (
    <Line>
      <AntButton
        className="iui-button"
        color={primary ? 'primary' : 'default'}
        variant={primary ? 'solid' : 'filled'}
        onClick={() => onClick?.()}
        // A long label goes on in the next line.
        style={{
          maxWidth: '100%',
          height: 'auto',
          minHeight: token.controlHeight,
          paddingBlock: token.paddingXXS,
          whiteSpace: 'normal',
        }}
      >
        {/* A string or a span would get a space between two Chinese characters. */}
        <Typography.Text style={{ color: 'inherit' }}>
          {toLabel(label, children)}
        </Typography.Text>
      </AntButton>
    </Line>
  );
};
