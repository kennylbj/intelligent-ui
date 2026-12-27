import { defineSpec } from '../core/spec.js';
import { about } from './locale/zh/about.js';

/*
 * The component set as the model sees it. Saved chats contain code written
 * against it: add components and props, but never rename or remove any.
 */
export const spec = /* @__PURE__ */ defineSpec({
  Stack: {
    about: about.Stack,
    props: {
      children: 'children',
      direction: '"column"|"row"?',
      row: 'boolean?',
    },
  },
  Section: {
    about: about.Section,
    props: { title: 'string', children: 'children' },
  },
  Stat: {
    about: about.Stat,
    props: {
      label: 'string',
      value: 'number|string',
      unit: 'string?',
      tone: '"success"|"warning"|"danger"?',
    },
  },
  Note: {
    about: about.Note,
    props: { text: 'string', tone: '"info"|"success"|"warning"|"error"?' },
  },
  Text: {
    about: about.Text,
    props: { content: 'string', muted: 'boolean?' },
  },
  Tag: {
    about: about.Tag,
    props: {
      text: 'string',
      color: '"green"|"red"|"orange"|"blue"|"default"?',
    },
  },
  Table: {
    about: about.Table,
    props: { columns: '{key,title}[]', rows: 'object[]' },
  },
  Chart: {
    about: about.Chart,
    props: {
      type: '"bar"|"line"|"pie"',
      data: 'object[]',
      x: 'string',
      y: 'string[]',
      unit: 'string?',
    },
  },
  Tabs: {
    about: about.Tabs,
    props: { children: 'children' },
    accepts: { value: 'bind:string?' },
  },
  TabItem: {
    about: about.TabItem,
    props: { label: 'string', children: 'children' },
    accepts: { value: 'string?' },
  },
  Steps: {
    about: about.Steps,
    props: { items: '{title,description?}[]', current: 'number?' },
  },
  Slider: {
    about: about.Slider,
    props: {
      label: 'string',
      value: 'bind:number',
      min: 'number',
      max: 'number',
      step: 'number?',
      unit: 'string?',
    },
  },
  NumberInput: {
    about: about.NumberInput,
    props: {
      label: 'string',
      value: 'bind:number',
      min: 'number?',
      max: 'number?',
      step: 'number?',
      unit: 'string?',
    },
  },
  Select: {
    about: about.Select,
    props: {
      label: 'string',
      value: 'bind:string',
      options: '{value,label}[]',
    },
  },
  Switch: {
    about: about.Switch,
    props: { label: 'string', value: 'bind:boolean' },
  },
  Checkbox: {
    about: about.Checkbox,
    props: { label: 'string', value: 'bind:boolean' },
  },
  TextInput: {
    about: about.TextInput,
    props: {
      label: 'string',
      value: 'bind:string',
      placeholder: 'string?',
    },
  },
  Button: {
    about: about.Button,
    props: { label: 'string', onClick: 'action', primary: 'boolean?' },
  },
});

export type Spec = typeof spec;
