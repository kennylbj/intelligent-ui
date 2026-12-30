import { spec } from '../antd/spec.js';
import { buildGuide } from '../core/guide.js';
import text from './template.md';

/**
 * Teaches a model to write UIs with the Ant Design components. Goes into the
 * system prompt. The UIs are in the language of the user's message.
 *
 * The text says once that every input takes `onChange`, so the lines of the
 * inputs leave it out.
 */
export const guide: string = buildGuide(spec, {
  text,
  nested: 'takes children',
  stop: '. ',
}).replaceAll('; onChange: (value) => void', '');
