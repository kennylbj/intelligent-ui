import { buildGuide, type KitSpec } from '@kennylbj/intelligent-ui';
import type { Stack } from '@kennylbj/intelligent-ui/antd';
import { guide as antdGuide } from '@kennylbj/intelligent-ui/guide';
import { defineSpec } from '@kennylbj/intelligent-ui/kit';
import type { IntelligentUIProps } from '@kennylbj/intelligent-ui/react';

const spec: KitSpec = defineSpec({ A: { about: 'About A', props: {} } });
const guide: string = buildGuide(spec, {
  text: '{{components}}',
  nested: '',
  stop: '. ',
});
if (!guide.includes('About A')) throw new Error(guide);
if (!antdGuide.includes('<Stack')) throw new Error(antdGuide);

export const row: Parameters<typeof Stack>[0] = { row: true };
export const source: IntelligentUIProps['source'] = '';
// @ts-expect-error The types are really there
export const wrong: IntelligentUIProps['source'] = 1;
