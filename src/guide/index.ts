import { spec } from '../antd/spec.js';
import { buildGuide } from '../core/guide.js';
import text from './template.md';

/**
 * Teaches a model to write UIs with the Ant Design components. Goes into the
 * system prompt. The UIs are in the language of the user's message.
 */
export const guide: string = buildGuide(spec, {
  text,
  nested: 'takes children',
  stop: '. ',
});
