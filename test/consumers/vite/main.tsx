import { buildGuide } from '@kennylbj/intelligent-ui';
import { defineKit, defineSpec, useDraft } from '@kennylbj/intelligent-ui/kit';
import { createRoot } from 'react-dom/client';

const spec = defineSpec({
  Name: { about: 'A name', props: { value: 'bind:string' } },
});

const kit = defineKit(spec, {
  Name: ({ value, onChange }) => {
    const [draft, send] = useDraft(value, onChange);
    return <input value={draft} onChange={(e) => send(e.target.value)} />;
  },
});

const guide = buildGuide(kit.spec, {
  text: '{{components}}',
  nested: 'nested',
  stop: '. ',
});

createRoot(document.getElementById('root') as HTMLElement).render(
  <>
    <kit.components.Name value="consumer-ok" onChange={() => {}} />
    <pre>{guide}</pre>
  </>,
);
