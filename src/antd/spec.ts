import { defineSpec } from '../core/spec.js';

/*
 * The component set as the model sees it. The wording of `about` was tested
 * with a real model: see AGENTS.md before changing it. Saved chats contain code written
 * against it: add components and props, but never rename or remove any.
 */
export const spec = /* @__PURE__ */ defineSpec({
  Stack: {
    about: 'Its children are one below the other; row puts them side by side',
    props: {
      children: 'children',
      row: 'boolean?',
    },
    accepts: { direction: '"column"|"row"?' },
  },
  Section: {
    about: '',
    props: { title: 'string', children: 'children' },
  },
  Stat: {
    about: 'One key figure. tone is for good or bad news only',
    props: {
      label: 'string',
      value: 'number|string',
      unit: 'string?',
      tone: '"success"|"warning"|"danger"?',
    },
  },
  Progress: {
    about: 'max is 100 by default',
    props: {
      label: 'string',
      value: 'number',
      max: 'number?',
      unit: 'string?',
      tone: '"success"|"warning"|"danger"?',
    },
  },
  Note: {
    about: 'A hint or a conclusion',
    props: { text: 'string', tone: '"info"|"success"|"warning"|"error"?' },
  },
  Text: {
    about: '',
    props: { content: 'string', muted: 'boolean?' },
  },
  Tag: {
    about: 'A status label',
    props: {
      text: 'string',
      color: '"green"|"red"|"orange"|"blue"|"default"?',
    },
  },
  Table: {
    about: 'The key of each column names a field of the objects in rows',
    props: { columns: '{key,title}[]', rows: 'object[]' },
  },
  Chart: {
    about:
      "x names the category field of the objects in data, and y their number fields, exactly as in data. They are the legend, so name them in the user's language",
    props: {
      type: '"bar"|"line"|"pie"',
      data: 'object[]',
      x: 'string',
      y: 'string[]',
      unit: 'string?',
      title: 'string?',
    },
  },
  Tabs: {
    about: 'Holds a TabItem for each',
    props: { children: 'children' },
    accepts: { value: 'bind:string?' },
  },
  TabItem: {
    about: '',
    props: { label: 'string', children: 'children' },
    accepts: { value: 'string?' },
  },
  Steps: {
    about: 'Or a timeline. current counts from 0',
    props: { items: '{title,description?}[]', current: 'number?' },
  },
  Slider: {
    about: '',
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
    about: '',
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
    about: '',
    props: {
      label: 'string',
      value: 'bind:string',
      options: '{value,label}[]',
    },
  },
  Switch: {
    about: '',
    props: { label: 'string', value: 'bind:boolean' },
  },
  Checkbox: {
    about: '',
    props: { label: 'string', value: 'bind:boolean' },
  },
  TextInput: {
    about: '',
    props: {
      label: 'string',
      value: 'bind:string',
      placeholder: 'string?',
    },
  },
  Button: {
    about: '',
    props: { label: 'string', onClick: 'action', primary: 'boolean?' },
  },
  Drag: {
    about: 'Around SVG elements to drag',
    props: { onMove: 'move', children: 'children' },
  },
});

export type Spec = typeof spec;
