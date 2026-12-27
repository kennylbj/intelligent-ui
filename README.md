# Intelligent UI

Let a language model answer with an interactive UI: a calculator, a table with filters, a chart, a form.

The model writes a small React component in a `ui` code block. This package runs it in a sandbox and draws it with components that you choose. The code never touches your page: it runs in QuickJS inside a Web Worker, and only plain data comes back.

## Usage

```tsx
import { antdKit } from '@kennylbj/intelligent-ui/antd';
import { IntelligentUI } from '@kennylbj/intelligent-ui/react';

<IntelligentUI
  source={code} // what is inside the ui block
  streaming={!finished}
  kit={antdKit}
  onAsk={(text) => setDraft(text)}
  placeholder={<Spinner />}
  fallback={<pre>{code}</pre>}
/>;
```

Put the text of `@kennylbj/intelligent-ui/guide` into the system prompt. It teaches the model the format and the components. It is in Chinese, the language it was tested in.

`onAsk` is called when the user clicks a button that suggests a next message. Let the user see and send it; a program should never send messages by itself.

## Entry points

| Import                                            | Holds                                           | Needs                   |
| ------------------------------------------------- | ----------------------------------------------- | ----------------------- |
| `@kennylbj/intelligent-ui`                        | Component descriptions and the guide builder    | –                       |
| `@kennylbj/intelligent-ui/react`                  | `<IntelligentUI>`                               | React 19                |
| `@kennylbj/intelligent-ui/antd`                   | 18 Ant Design components, together as `antdKit` | React 19, antd, echarts |
| `@kennylbj/intelligent-ui/guide`, `…/guide.zh.md` | The guide for the model                         | –                       |
| `@kennylbj/intelligent-ui/kit`                    | Helpers for making your own component set       | React 19                |
| `@kennylbj/intelligent-ui/worker.js`              | The sandbox                                     | –                       |

## The Worker

Bundlers that understand `new Worker(new URL(…, import.meta.url))` find the Worker by themselves: Vite, webpack 5, Turbopack. For others, serve `worker.js` and pass `createWorker={() => new Worker('/path/to/worker.js')}`.

With a Content Security Policy, the page needs `worker-src` for the address of the Worker. The response with the Worker file needs `script-src 'wasm-unsafe-eval'` if it has a policy of its own. The page itself needs neither `unsafe-eval` nor `wasm-unsafe-eval`.

Built for Chrome 105 and later.

## Your own components

Describe each component once. The description writes the model's guide, filters the props and types the React component.

```tsx
import { buildGuide } from '@kennylbj/intelligent-ui';
import { defineKit, defineSpec, useDraft } from '@kennylbj/intelligent-ui/kit';

const spec = defineSpec({
  Name: {
    about: 'A text field for a name',
    props: { label: 'string', value: 'bind:string' },
  },
});

export const kit = defineKit(spec, {
  Name: ({ label, value, onChange }) => {
    const [draft, send] = useDraft(value, onChange);
    return (
      <label>
        {label}
        <input value={draft} onChange={(e) => send(e.target.value)} />
      </label>
    );
  },
});

export const guide = buildGuide(spec, {
  text: 'You can use these components:\n{{components}}',
  nested: 'takes children',
  stop: '. ',
});
```

Use `useDraft` in every field the user types in. The sandbox answers a few milliseconds after each key press, and without the hook letters typed in the middle of a text are lost.

## Development

See [AGENTS.md](AGENTS.md).
