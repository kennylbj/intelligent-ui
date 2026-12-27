import { buildGuide, type KitSpec } from '@kennylbj/intelligent-ui';
import { defineSpec } from '@kennylbj/intelligent-ui/kit';

const spec: KitSpec = defineSpec({ A: { about: 'About A', props: {} } });
const guide: string = buildGuide(spec, {
  text: '{{components}}',
  nested: '',
  stop: '. ',
});
if (!guide.includes('About A')) throw new Error(guide);
