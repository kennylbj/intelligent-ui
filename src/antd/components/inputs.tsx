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
import { useDraft } from '../../kit/useDraft.js';
import { text } from '../locale/zh/text.js';
import { type Props, toLabel, toList, toNumber, toPlain } from '../read.js';
import { useButtonAlign } from './layout.js';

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

export const Slider = (props: Props<'Slider'>) => {
  const { label, value, min, max, step, unit, onChange } = props;
  const id = useId();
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
        step={toNumber(step) ?? 1}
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
  const [focused, setFocused] = useState(false);
  const [shown, send] = useDraft<number | undefined | null, number>(
    current,
    onChange,
  );
  return (
    <Field id={id} label={toLabel(label)}>
      <InputNumber
        id={id}
        min={toNumber(min)}
        max={toNumber(max)}
        step={toNumber(step)}
        suffix={toLabel(unit)}
        // Cleared to type another number: the program gets 0 meanwhile, and
        // the field shows it once the user leaves.
        value={shown === null && !focused ? current : shown}
        onChange={(next) => (next === null ? send(null, 0) : send(next))}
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
  return (
    <Field id={id} label={toLabel(label)}>
      <AntSelect
        id={id}
        value={shown}
        onChange={(next) => send(next)}
        options={toList<Props<'Select'>['options'][number]>(options).map(
          (option) =>
            option !== null && typeof option === 'object'
              ? {
                  value: option.value,
                  label: toLabel(option.label ?? option.value),
                }
              : { value: option, label: toLabel(option) },
        )}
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
      <label htmlFor={id}>{toLabel(label)}</label>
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
  const [shown, send] = useDraft(toPlain(value), onChange);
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
