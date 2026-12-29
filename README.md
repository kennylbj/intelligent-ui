# Intelligent UI

Let a language model answer with an interactive UI: a calculator, a table with filters, a chart, a form, or a moving picture that explains how something works.

The model writes a small React component in a `ui` code block. This package runs it in a sandbox and draws it with components that you choose. The code never touches your page: it runs in QuickJS inside a Web Worker, and only plain data comes back.

Inspired by [How we built Intelligent UI](https://openai.com/index/how-we-built-intelligent-ui/) by OpenAI. This is an independent project, not affiliated with or endorsed by OpenAI.

## Examples

DeepSeek V4.1 Flash wrote these UIs, with the guide of this package as its only instructions.

| Explain with a picture that moves                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="https://raw.githubusercontent.com/kennylbj/intelligent-ui/main/docs/images/rocket.png" width="560" alt="A question about rocket launches, answered with an animated launch, a slider for the throttle, and the altitude and speed of the rocket"> |

| Calculate                                                                                                                                                                                                                                       | Compare                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="https://raw.githubusercontent.com/kennylbj/intelligent-ui/main/docs/images/calculator.png" width="400" alt="A question for a mortgage calculator, answered with fields for the loan, the rate and the term, and the monthly payment"> | <img src="https://raw.githubusercontent.com/kennylbj/intelligent-ui/main/docs/images/comparison.png" width="400" alt="Figures of three departments, answered with a table and a bar chart of the profit"> |

| Filter                                                                                                                                                                                                     | Fill in a form                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="https://raw.githubusercontent.com/kennylbj/intelligent-ui/main/docs/images/filter.png" width="400" alt="A list of contracts, answered with a table that a drop-down list filters by department"> | <img src="https://raw.githubusercontent.com/kennylbj/intelligent-ui/main/docs/images/form.png" width="400" alt="A leave request form with a button that puts the next message into the message box"> |

| Try out values, here in dark mode                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="https://raw.githubusercontent.com/kennylbj/intelligent-ui/main/docs/images/sliders-dark.png" width="400" alt="A budget split with three sliders, and the amount that is left"> |

## Install

```sh
npm install @kennylbj/intelligent-ui react antd echarts
```

React, Ant Design and ECharts are only needed for the entry points that use them, listed below.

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

Put the text of `@kennylbj/intelligent-ui/guide` into the system prompt. It teaches the model the format and the components. The guide is in English, and the UIs are in the language of the user's message; this was tested with requests in English and Chinese. The few words that the components add themselves, such as Yes and No, follow the `locale` of Ant Design's `ConfigProvider`: Chinese, or English for any other language.

While `source` only gets longer, the UI keeps what the user has typed and chosen. Any other source starts a new UI.

A reply that was stopped halfway has no finished program. Pass `autoclose(code) ?? code`, with `autoclose` from `@kennylbj/intelligent-ui`, to keep what there is of the UI.

`onAsk` is called when the user clicks a button that suggests a next message. Let the user see and send it; a program should never send messages by itself.

## Entry points

| Import                                         | Holds                                              | Needs                   |
| ---------------------------------------------- | -------------------------------------------------- | ----------------------- |
| `@kennylbj/intelligent-ui`                     | Component descriptions, guide builder, `autoclose` | –                       |
| `@kennylbj/intelligent-ui/react`               | `<IntelligentUI>`                                  | React 19                |
| `@kennylbj/intelligent-ui/antd`                | 20 Ant Design components, together as `antdKit`    | React 19, antd, echarts |
| `@kennylbj/intelligent-ui/guide`, `…/guide.md` | The guide for the model                            | –                       |
| `@kennylbj/intelligent-ui/kit`                 | Helpers for making your own component set          | React 19                |
| `@kennylbj/intelligent-ui/worker.js`           | The sandbox                                        | –                       |

## Moving pictures

A UI can draw with SVG tags, next to the components:

```tsx
export default function App() {
  const [x, setX] = useState(100);
  const [running, setRunning] = useState(false);
  useFrame((dt) => setX((x) => (x + 200 * dt) % 680), running);
  return (
    <Stack>
      <svg viewBox="0 0 680 200">
        <Drag onMove={(at) => setX(at.x)}>
          <circle cx={x} cy={100} r={20} fill="#1677ff" />
        </Drag>
      </svg>
      <Button
        label={running ? 'Pause' : 'Start'}
        onClick={() => setRunning(!running)}
      />
    </Stack>
  );
}
```

- `useFrame(each, running)` calls `each` before every frame, with the seconds since the last one. A picture rests while the reply is still being written, while it is off the screen, and after an error, until the user does something.
- `<Drag>` tells where the pointer is, in units of the `viewBox`.
- SVG is limited to shapes, texts, gradients, clip paths and markers, with a fixed list of attributes. Nothing in it can load a file. A picture is as wide as its place.
- `fill="var(--ui-accent)"` takes a colour of the theme. There are also `ink`, `muted`, `line`, `panel`, `soft`, `good`, `warn` and `bad`. A picture with these colours only follows the theme, also a dark one. One with a colour of its own is always on white, because the model doesn't know the theme.

QuickJS runs a program many times slower than the browser would. A few hundred shapes move at 60 frames a second. Pictures that are calculated pixel by pixel, or simulations of thousands of bodies, are too much for it.

A model thinks long about a moving picture. DeepSeek V4.1 Flash needed 6,000 to 26,000 tokens for one, most of them for thinking. Allow at least 32,000 tokens for a reply, or some will end before the UI has begun.

In ordinary React code, both come from `@kennylbj/intelligent-ui/antd`, so that a UI can become a part of an app. `/kit` has `useFrame` for your own component set.

## The Worker

Vite 8, webpack 5 and Turbopack find the Worker by themselves. In these cases, tell the package where it is:

| Case                                     | What to do                                                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Vite 5 to 7                              | `import url from '@kennylbj/intelligent-ui/worker.js?url'` and `createWorker={() => new Worker(url)}`            |
| Another bundler, or the CommonJS build   | Serve `worker.js` and pass `createWorker={() => new Worker('/path/to/worker.js')}`                               |
| Scripts on another origin, such as a CDN | Browsers start Workers from the page's own origin only: serve `worker.js` there and pass `createWorker` as above |

Pass `createWorker` in tests as well: there is no Worker in jsdom. Without a Worker that starts, the user sees the `fallback`.

With a Content Security Policy, the page needs `worker-src` for the address of the Worker. The response with the Worker file needs `script-src 'wasm-unsafe-eval'` if it has a policy of its own. The page itself needs neither `unsafe-eval` nor `wasm-unsafe-eval`.

Built for Chrome 105 and later.

Plain HTML tags in a UI, such as `<p>`, take their colour and font from the page around it. In dark mode, set both there.

## Limits

A program that goes over one of these limits stops, or is drawn without its end, and `onError` hears about it.

| What                                        | Limit             |
| ------------------------------------------- | ----------------- |
| Source                                      | 32,768 characters |
| Time for one drawing, one click or frame    | 0.3 s             |
| Memory                                      | 32 MB             |
| Components in one UI                        | 1,000             |
| Table cells, steps and the like in one UI   | about 10,000      |
| Text in one UI                              | about 100,000     |
| Elements and texts in one UI                | 5,000             |
| UIs running at the same time, over the page | 6                 |

The others wait or go to sleep with their state.

Longer texts and lists are cut without an error: texts at 20,000 characters, words without a space at 1,000, the outline of a shape at 100,000, lists at 2,000 items, a suggested message at 2,000 characters. The Ant Design components draw fewer:

| What         | Limit                                                                      | What the reader sees   |
| ------------ | -------------------------------------------------------------------------- | ---------------------- |
| Chart        | 1,000 points in a series, 5,000 altogether, 20 series                      | A note below           |
| Pie          | 7 slices and one for the rest                                              | The slice for the rest |
| Steps, tabs  | 100 steps, 50 tabs                                                         | A note below           |
| Table        | 50 columns, 500 characters in a cell and 5,000 in a row; 15 rows on a page | … and the pages        |
| Description  | 500 characters below a step                                                | …                      |
| Label, title | 200 characters                                                             | …                      |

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
  text: `To answer with an interactive UI, write a React component in a \`ui\` code block:

\`\`\`ui
export default function App() {
  const [name, setName] = useState('');
  return <Name label="Name" value={name} onChange={setName} />;
}
\`\`\`

You can use these components, plain HTML tags for text, and React's hooks:
{{components}}

ask('…') in a click puts a text into the user's message box.`,
  nested: 'takes children',
  stop: '. ',
});
```

This is only the bare minimum. `src/guide/template.md` in the repository is a template that was tested with a real model.

A component gets data in its props, and elements in `children` and `object[]` props only: elsewhere an element becomes its text. Functions reach it only through `action` and `move` props and `onChange`. The program is not type checked, so expect any kind of value in any prop. One that throws is left out, and the rest of the UI stays. If a component draws much from little data, such as a table, tell its size in the third parameter of `defineKit`.

Use `useDraft` in every field the user types in. The sandbox answers a few milliseconds after each key press, and without the hook letters typed in the middle of a text are lost.

## Testing a model

Models differ in how well they write UIs. In a copy of the repository, this asks one 74 requests, 53 in Chinese and 21 in English. 60 are for a UI and 14 for plain text:

```sh
pnpm build
EVAL_URL=https://host/v1 EVAL_KEY=... EVAL_MODEL=... pnpm eval:run my-model-1
pnpm eval:check my-model-1
```

The first run saves the replies in `eval/results/my-model-1/`. The check draws them, uses them like a person would, and compares the results. A model passes if at least 95% of the UIs are right and no request for plain text got one. Do it twice, because replies vary. The second run needs another name, such as `my-model-2`: replies that are already there aren't asked for again.

`EVAL_PROMPT=file` sends your own system prompt, with `{{guide}}` where the guide belongs. The variables can also be in a file `.env`. The other settings are at the top of `eval/run.mjs`.

If only another computer can reach the model, copy `eval/` and `dist/guide.md` there, in the same folders. `node eval/run.mjs my-model-1` needs nothing but Node 22. Then bring back `eval/results/my-model-1/` for the check.

## Development

See `AGENTS.md` in the repository. Issues and pull requests are welcome.

There is no promise of support, also not for security problems. `AGENTS.md` describes how the sandbox works and what it doesn't stop: read it before you rely on it.

## License

[MIT](https://github.com/kennylbj/intelligent-ui/blob/main/LICENSE). The Worker contains [QuickJS](https://bellard.org/quickjs/), through [quickjs-emscripten](https://github.com/justjake/quickjs-emscripten), and [Sucrase](https://github.com/alangpierce/sucrase), under the MIT License, and ts-interface-checker, under the Apache License 2.0. The notices of all parts are at the top of `dist/worker.js`.
