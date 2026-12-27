import { template } from '../antd/locale/zh/guide.js';
import { spec } from '../antd/spec.js';
import { buildGuide } from '../core/guide.js';

/**
 * Teaches a model to write UIs with the Ant Design components. Goes into the
 * system prompt. In Chinese, the language it was tested in.
 */
export const guide: string = buildGuide(spec, template);
