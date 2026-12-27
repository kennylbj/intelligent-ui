// A page for trying replies. Paste one, or choose a recorded one.
import { antdKit } from '@kennylbj/intelligent-ui/antd';
import { type Failure, IntelligentUI } from '@kennylbj/intelligent-ui/react';
import {
  Alert,
  Button,
  ConfigProvider,
  Flex,
  Input,
  Select,
  theme,
} from 'antd';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const START = `export default function App() {
  const [name, setName] = useState('');
  return (
    <Section title="Hello">
      <TextInput label="Name" value={name} onChange={setName} />
      <Note text={name ? \`Hello, \${name}!\` : 'Who are you?'} />
      <Button label="Ask" primary onClick={() => ask(\`I am \${name}\`)} />
    </Section>
  );
}`;

const Playground = ({ onDark }: { onDark: () => void }) => {
  const { token } = theme.useToken();
  const [names, setNames] = useState<string[]>([]);
  const [code, setCode] = useState(START);
  const [length, setLength] = useState<number | null>(null);
  const [asked, setAsked] = useState('');
  const [failure, setFailure] = useState<Failure | null>(null);

  useEffect(() => {
    fetch('/replies')
      .then((response) => response.text())
      .then((text) => setNames(text.split('\n')));
  }, []);

  // Replays the code at about the speed of a model.
  useEffect(() => {
    if (length === null) return;
    const timer = setTimeout(
      () => setLength(length < code.length ? length + 12 : null),
      40,
    );
    return () => clearTimeout(timer);
  }, [length, code]);

  const show = (next: string) => {
    setCode(next);
    setFailure(null);
    setAsked('');
  };

  return (
    <Flex
      gap={24}
      style={{
        minHeight: '100vh',
        padding: 24,
        boxSizing: 'border-box',
        background: token.colorBgContainer,
      }}
    >
      <Flex vertical gap={12} style={{ flex: 1, minWidth: 0 }}>
        <Flex gap={12}>
          <Select
            showSearch
            placeholder="Recorded replies"
            style={{ flex: 1 }}
            options={names.map((name) => ({ value: name, label: name }))}
            onChange={async (name) =>
              show(await (await fetch(`/replies/${name}`)).text())
            }
          />
          <Button onClick={() => setLength(0)}>Stream</Button>
          <Button onClick={onDark}>Dark</Button>
        </Flex>
        <Input.TextArea
          value={code}
          onChange={({ target }) => show(target.value)}
          autoSize={{ minRows: 20 }}
          style={{ fontFamily: 'monospace', fontSize: 12 }}
        />
      </Flex>
      <Flex vertical gap={12} style={{ flex: 1, minWidth: 0 }}>
        <IntelligentUI
          kit={antdKit}
          source={length === null ? code : code.slice(0, length)}
          streaming={length !== null}
          onAsk={setAsked}
          onError={setFailure}
        />
        {asked && <Alert type="info" title={asked} />}
        {failure && (
          <Alert type="error" title={`${failure.code}: ${failure.message}`} />
        )}
      </Flex>
    </Flex>
  );
};

const App = () => {
  const [dark, setDark] = useState(false);
  return (
    <ConfigProvider theme={{ algorithm: dark ? theme.darkAlgorithm : [] }}>
      <Playground onDark={() => setDark(!dark)} />
    </ConfigProvider>
  );
};

document.body.style.margin = '0';
createRoot(document.getElementById('root') as HTMLElement).render(<App />);
