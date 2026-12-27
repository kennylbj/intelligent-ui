import { expectTypeOf, test } from 'vitest';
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
