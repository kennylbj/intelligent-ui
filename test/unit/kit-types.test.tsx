import { expectTypeOf, test } from 'vitest';
import type { PropType } from '../../src/core/index.js';
import { defineKit, defineSpec, type PropsOf } from '../../src/kit/index.js';

const spec = defineSpec({
  Field: {
    about: '',
    props: {
      label: 'string',
      value: 'bind:number',
      tone: '"info"|"error"?',
      rows: 'object[]?',
    },
    accepts: { hint: 'string?' },
  },
  Tabs: {
    about: '',
    props: { children: 'children' },
    accepts: { value: 'bind:string?' },
  },
  Button: { about: '', props: { onClick: 'action' } },
});

const Field = () => null;

test('prop strings become TypeScript types', () => {
  type Field = PropsOf<(typeof spec)['Field']>;
  expectTypeOf<Field['label']>().toEqualTypeOf<string>();
  expectTypeOf<Field['value']>().toEqualTypeOf<number>();
  expectTypeOf<Field['tone']>().toEqualTypeOf<'info' | 'error' | undefined>();
  expectTypeOf<Field['hint']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Field['onChange']>().toEqualTypeOf<(value: number) => void>();

  type Tabs = PropsOf<(typeof spec)['Tabs']>;
  expectTypeOf<Tabs['value']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Tabs['onChange']>().toEqualTypeOf<
    ((value: string) => void) | undefined
  >();

  type Button = PropsOf<(typeof spec)['Button']>;
  expectTypeOf<Button['onClick']>().toEqualTypeOf<() => void>();
});

test('a kit needs a component for every description', () => {
  // @ts-expect-error Tabs and Button are missing
  defineKit(spec, { Field });
  defineKit(spec, { Field, Tabs: () => null, Button: () => null });
});

test('every kind of prop has its type', () => {
  type Of<P extends PropType> = PropsOf<{
    about: '';
    props: { a: P };
  }>;
  expectTypeOf<Of<'boolean'>['a']>().toEqualTypeOf<boolean>();
  expectTypeOf<Of<'number|string'>['a']>().toEqualTypeOf<number | string>();
  expectTypeOf<Of<'string[]'>['a']>().toEqualTypeOf<string[]>();
  expectTypeOf<Of<'object[]'>['a']>().toEqualTypeOf<Record<string, any>[]>();
  expectTypeOf<Of<'{key,title}[]'>['a']>().toEqualTypeOf<
    { key: string; title: string }[]
  >();
  expectTypeOf<Of<'{value,label}[]'>['a']>().toEqualTypeOf<
    { value: string; label: string }[]
  >();
  expectTypeOf<Of<'{title,description?}[]'>['a']>().toEqualTypeOf<
    { title: string; description?: string }[]
  >();
  expectTypeOf<Of<'action?'>['a']>().toEqualTypeOf<(() => void) | undefined>();
  expectTypeOf<Of<'move'>['a']>().toEqualTypeOf<
    (position: { x: number; y: number }) => void
  >();
  expectTypeOf<Of<'bind:"a"|"b"'>['onChange']>().toEqualTypeOf<
    (value: 'a' | 'b') => void
  >();
  expectTypeOf<Of<'bind:string[]?'>['a']>().toEqualTypeOf<
    string[] | undefined
  >();
});

test('a prop type that does not exist is a type error', () => {
  // @ts-expect-error A spelling mistake
  defineSpec({ A: { about: '', props: { a: 'nubmer' } } });
  // @ts-expect-error Words and types can't be mixed
  defineSpec({ A: { about: '', props: { a: '"a"|number' } } });
});
