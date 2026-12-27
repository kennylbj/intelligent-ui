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
import { text } from '../locale/zh/text.js';
import { type Props, toLabel, toList, toNumber, toPlain } from '../read.js';
import { MOST } from '../sizes.js';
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
const stepFor = (...numbers: unknown[]): number => {
  const decimals = numbers.map(
    (number) => String(toNumber(number) ?? 0).split('.')[1]?.length ?? 0,
  );
  return 10 ** -Math.min(Math.max(...decimals), 4);
};

export const Slider = (props: Props<'Slider'>) => {
  const { label, value, min, max, step, unit, onChange } = props;
  const id = useId();
  // Only once: the value has fewer decimals at some places of the slider.
  const [ownStep] = useState(() => stepFor(value, min, max));
  const [shown, send] = useDraft(toNumber(value), onChange);
  return (
    <Field
      id={id}
      label={
        <>
          {toLabel(label)}
          {`${text.colon}${shown ?? ''}`}
          {toLabel(unit)}
        </>
      }
    >
      <AntSlider
        ariaLabelledByForHandle={`${id}label`}
        min={toNumber(min) ?? 0}
        max={toNumber(max) ?? 100}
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
        labelRender={({ label }) => <div style={WRAP}>{label}</div>}
        style={{ height: 'auto' }}
      />
    </Field>
  );
};

export const Switch = ({ label, value, onChange }: Props<'Switch'>) => {
  const id = useId();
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
