import { defineSpec } from '../core/spec.js';

/*
 * The component set as the model sees it. The wording of `about` was tested
 * with a real model: see AGENTS.md before changing it. Saved chats contain code written
 * against it: add components and props, but never rename or remove any.
 */
export const spec = /* @__PURE__ */ defineSpec({
  Stack: {
    about:
      'Arranges its children, one below the other by default; row puts them side by side and wraps',
    props: {
      children: 'children',
      row: 'boolean?',
    },
    accepts: { direction: '"column"|"row"?' },
  },
  Section: {
    about: 'A title and its content',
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
    about: 'How far a task or a budget is, as a bar. max is 100 by default',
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
    about: 'A piece of text',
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
    about:
      'A table. rows is an array of objects, and the key of each column names a field of them',
    props: { columns: '{key,title}[]', rows: 'object[]' },
  },
  Chart: {
    about:
      "A chart. x names the category field of the objects in data, and y their number fields, spelled exactly as in data. These names are the legend, so write them in the user's language",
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
    about: 'Tabs, each a TabItem',
    props: { children: 'children' },
    accepts: { value: 'bind:string?' },
  },
  TabItem: {
    about: 'One tab',
    props: { label: 'string', children: 'children' },
    accepts: { value: 'string?' },
  },
  Steps: {
    about:
      'Steps or a timeline. current is the step in progress, counted from 0',
    props: { items: '{title,description?}[]', current: 'number?' },
  },
  Slider: {
    about: 'A slider',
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
    about: 'A number field',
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
    about: 'A drop-down list',
    props: {
      label: 'string',
      value: 'bind:string',
      options: '{value,label}[]',
    },
  },
  Switch: {
    about: 'A switch',
    props: { label: 'string', value: 'bind:boolean' },
  },
  Checkbox: {
    about: 'A checkbox',
    props: { label: 'string', value: 'bind:boolean' },
  },
  TextInput: {
    about: 'A text field',
    props: {
      label: 'string',
      value: 'bind:string',
      placeholder: 'string?',
    },
  },
  Button: {
    about: 'A button',
    props: { label: 'string', onClick: 'action', primary: 'boolean?' },
  },
  Drag: {
    about: 'Goes around SVG elements that the user can drag',
    props: { onMove: 'move', children: 'children' },
  },
});

export type Spec = typeof spec;
