import { spec } from '../../src/antd/spec.js';
import type { ComponentSpec } from '../../src/core/spec.js';
import { expect, look, test } from './helpers.js';

/*
 * Every prop, and every word that a prop may hold, must make a difference on
 * screen. The comparison with a direct run can't notice a prop that lost its
 * effect, because both use the components of today.
 *
 * For each component: a complete example, and what to put in place of single
 * props. Words are taken from the spec. A new prop needs a line here.
 */
const OPTIONS =
  "[{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }]";
const DATA = "[{ n: 'x', v: 1, w: 2 }, { n: 'y', v: 3, w: 4 }]";
const field = { label: '"one"', onChange: '{() => {}}' };

const EXAMPLES: Record<
  string,
  { props: Record<string, string>; other: Record<string, string> }
> = {
  Stack: { props: {}, other: { row: '{true}' } },
  Section: { props: { title: '"one"' }, other: { title: '"two"' } },
  Stat: {
    props: { label: '"one"', value: '{1}' },
    other: { label: '"two"', value: '{2}', unit: '"kg"' },
  },
  Progress: {
    props: { label: '"one"', value: '{1}' },
    other: { label: '"two"', value: '{2}', max: '{5}', unit: '"kg"' },
  },
  Note: { props: { text: '"one"' }, other: { text: '"two"' } },
  Text: {
    props: { content: '"one"' },
    other: { content: '"two"', muted: '{true}' },
  },
  Tag: { props: { text: '"one"' }, other: { text: '"two"' } },
  Table: {
    props: {
      columns: "{[{ key: 'v', title: 'V' }]}",
      rows: `{${DATA}}`,
    },
    other: { columns: "{[{ key: 'w', title: 'V' }]}", rows: '{[{ v: 5 }]}' },
  },
  Chart: {
    props: { type: '"line"', data: `{${DATA}}`, x: '"n"', y: "{['v']}" },
    other: {
      data: "{[{ n: 'x', v: 2 }]}",
      x: '"w"',
      y: "{['w']}",
      unit: '"kg"',
      title: '"one"',
    },
  },
  Tabs: { props: {}, other: { value: '"b"' } },
  TabItem: { props: { label: '"one"' }, other: { label: '"two"' } },
  Steps: {
    props: { items: "{[{ title: 'a' }, { title: 'b' }]}" },
    other: {
      items: "{[{ title: 'a', description: 'd' }, { title: 'b' }]}",
      current: '{1}',
    },
  },
  Slider: {
    props: { ...field, value: '{4}', min: '{0}', max: '{10}' },
    other: {
      label: '"two"',
      value: '{5}',
      min: '{1}',
      max: '{20}',
      unit: '"kg"',
    },
  },
  NumberInput: {
    props: { ...field, value: '{4}' },
    other: {
      label: '"two"',
      value: '{5}',
      min: '{1}',
      max: '{20}',
      step: '{2}',
      unit: '"kg"',
    },
  },
  Select: {
    props: { ...field, value: '"a"', options: `{${OPTIONS}}` },
    other: {
      label: '"two"',
      value: '"b"',
      options: "{[{ value: 'a', label: 'Third' }]}",
    },
  },
  Switch: {
    props: { ...field, value: '{false}' },
    other: { label: '"two"', value: '{true}' },
  },
  Checkbox: {
    props: { ...field, value: '{false}' },
    other: { label: '"two"', value: '{true}' },
  },
  TextInput: {
    props: { ...field, value: '""' },
    other: { label: '"two"', value: '"text"', placeholder: '"hint"' },
  },
  Button: {
    props: { label: '"one"', onClick: '{() => {}}' },
    other: { label: '"two"', primary: '{true}' },
  },
  Drag: { props: { onMove: '{() => {}}' }, other: {} },
};

/** Props that can only be seen in use, and where that is tested. */
const ELSEWHERE = new Set([
  'Button.onClick', // attacks.test.ts
  'Drag.onMove', // pictures.test.ts
  'Slider.step', // usage.test.ts
  'TabItem.value', // usage.test.ts
]);

/** The words that say what a component does anyway. */
const USUAL: Record<string, string> = {
  'Stack.direction': '"column"',
  'Note.tone': '"info"',
};

const wordsOf = (type: string) =>
  [...type.matchAll(/"([^"]*)"/g)].map(([word]) => word);

for (const [name, { props, accepts }] of Object.entries<ComponentSpec>(spec)) {
  test(`every prop of ${name} has an effect`, async ({ sandbox }) => {
    const example = EXAMPLES[name];
    if (!example) throw new Error('No example');
    const all: Record<string, string> = { ...props, ...accepts };
    const children = {
      Tabs: '<TabItem label="a" /><TabItem label="b" />',
      TabItem: '<Text content="a" />',
      Stack: '<Text content="a" /><Text content="b" />',
      Section: '<Text content="a" />',
      Drag: '<text>a</text>',
    }[name];
    const around = {
      TabItem: ['<Tabs>', '</Tabs>'],
      Drag: ['<svg viewBox="0 0 9 9">', '</svg>'],
    }[name] ?? ['', ''];
    expect('children' in all).toBe(children !== undefined);

    const draw = async (changed: Record<string, string | null>) => {
      const attributes = Object.entries({ ...example.props, ...changed })
        .filter(([, value]) => value !== null)
        .map(([prop, value]) => `${prop}=${value}`)
        .join(' ');
      const element = `<${name} ${attributes}>${children ?? ''}</${name}>`;
      await sandbox.show(`export default () => ${around.join(element)}`);
      await expect(sandbox.ui.getByText('loading')).toHaveCount(0);
      const markup = await look(sandbox.page);
      if (children) expect(markup).toContain('>a<');
      return markup;
    };

    const usual = await draw({});
    for (const [prop, type] of Object.entries(all)) {
      const words = wordsOf(type);
      const looks = [];
      for (const word of words) looks.push(await draw({ [prop]: word }));
      expect(new Set(looks).size, prop).toBe(words.length);
      if (type.endsWith('?') && words.length > 0) {
        const same = words[looks.indexOf(await draw({ [prop]: null }))];
        expect(same, prop).toBe(USUAL[`${name}.${prop}`]);
      }

      const other = example.other[prop];
      if (other) {
        expect(await draw({ [prop]: other }), prop).not.toBe(usual);
      } else if (words.length === 0 && !type.startsWith('children')) {
        expect(ELSEWHERE, `${prop} is tested`).toContain(`${name}.${prop}`);
      }
    }
    expect(await sandbox.errors()).toEqual([]);
  });
}
