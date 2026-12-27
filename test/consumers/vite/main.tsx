import { buildGuide } from '@kennylbj/intelligent-ui';
import { antdKit } from '@kennylbj/intelligent-ui/antd';
import { guide } from '@kennylbj/intelligent-ui/guide';
import guideFile from '@kennylbj/intelligent-ui/guide.zh.md?raw';
import { defineKit, defineSpec, useDraft } from '@kennylbj/intelligent-ui/kit';
import { IntelligentUI } from '@kennylbj/intelligent-ui/react';
import { StrictMode } from 'react';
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

const own = buildGuide(kit.spec, {
  text: '{{components}}',
  nested: 'nested',
  stop: '. ',
});

const program = (element: string) => `export default function App() {
  const [name, setName] = useState('sandbox');
  return (<div>${element}<p>{'hello ' + name}</p></div>);
}`;

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <IntelligentUI
      kit={kit}
      source={program('<Name value={name} onChange={setName} />')}
    />
    <IntelligentUI
      kit={antdKit}
      source={program(
        '<TextInput label="Name" value={name} onChange={setName} />',
      )}
    />
    <pre>{own}</pre>
    <pre>{guide === guideFile ? 'same guide' : 'another guide'}</pre>
  </StrictMode>,
);
