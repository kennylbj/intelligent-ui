import {
  Button as AntButton,
  Checkbox as AntCheckbox,
  Select as AntSelect,
  Slider as AntSlider,
  Switch as AntSwitch,
  Flex,
  Input,
  InputNumber,
  Typography,
  theme,
} from 'antd';
import { type ReactNode, useId, useState } from 'react';
import { cutText } from '../../core/text.js';
import { useDraft } from '../../kit/useDraft.js';
import { type Props, toList, toNumber, toPlain } from '../read.js';
import { MOST } from '../sizes.js';
import { useReader } from '../useReader.js';
import { useButtonAlign } from './layout.js';

const WRAP = { whiteSpace: 'normal' } as const;

const Field = ({
  id,
  label,
  children,
}: {
  id: string;
  label: ReactNode;
  children: ReactNode;
}) => (
  <Flex vertical gap={4} style={{ flex: 1, minWidth: 180 }}>
    <label htmlFor={id} id={`${id}label`}>
      <Typography.Text type="secondary">{label}</Typography.Text>
    </label>
    {children}
  </Flex>
);

/** Steps that reach every number that the program names: 0.1 for 3.6. */
const stepFor = (value: unknown, min: number, max: number): number => {
  const decimals = [toNumber(value) ?? 0, min, max].map((number) => {
    const { length } = String(number).split('.')[1] ?? '';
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
  return (
    <Field
      id={id}
      label={
        <>
          {toLabel(label)}
          {`${words.colon}${shown === undefined ? '' : toNode(shown)}${words.gap(toPlain(unit))}`}
          {toLabel(unit)}
        </>
      }
    >
      <AntSlider
        ariaLabelledByForHandle={`${id}label`}
        min={min}
        max={max}
        step={toNumber(step) ?? ownStep}
        value={shown}
        onChange={(next) => send(next)}
      />
    </Field>
  );
};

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
  return (
    <Field id={id} label={toLabel(label)}>
      <InputNumber
        id={id}
        min={least}
        max={most}
        step={toNumber(step)}
        suffix={toLabel(unit)}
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
    <Flex gap={8} align="center">
      <AntSwitch id={id} checked={shown} onChange={(next) => send(next)} />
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
    <Field id={id} label={toLabel(label)}>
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
    <AntButton
      type={primary ? 'primary' : 'default'}
      onClick={() => onClick?.()}
      // A long label goes on in the next line.
      style={{
        alignSelf: useButtonAlign(),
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
  );
};
