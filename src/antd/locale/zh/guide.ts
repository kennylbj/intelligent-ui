import type { GuideTemplate } from '../../../core/guide.js';
import text from './guide.md';

export const template: GuideTemplate = {
  text,
  nested: '有子内容',
  stop: '。',
};
