# Intelligent UI

Let a language model answer with an interactive UI: a calculator, a table with filters, a chart, a form.

The model writes a small React component in a `ui` code block. This package runs it in a sandbox and draws it with components that you choose. The code never touches your page: it runs in QuickJS inside a Web Worker, and only plain data comes back.

> Under construction. The runtime and the Ant Design components are not in the package yet.

## Entry points

| Import                         | Holds                                        | Needs    |
| ------------------------------ | -------------------------------------------- | -------- |
| `@kennylbj/intelligent-ui`     | Component descriptions and the guide builder | –        |
| `@kennylbj/intelligent-ui/kit` | Helpers for making your own component set    | React 19 |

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
